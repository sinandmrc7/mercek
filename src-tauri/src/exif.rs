use serde::Serialize;
use std::fs::File;
use std::io::Read;
use std::path::Path;

const MAX_EXIF_READ_BYTES: usize = 256 * 1024;

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExifData {
    pub camera: Option<String>,
    pub lens: Option<String>,
    pub focal_length: Option<String>,
    pub aperture: Option<String>,
    pub shutter_speed: Option<String>,
    pub iso: Option<u32>,
    pub taken_at: Option<String>,
}

impl ExifData {
    fn is_empty(&self) -> bool {
        self.camera.is_none()
            && self.lens.is_none()
            && self.focal_length.is_none()
            && self.aperture.is_none()
            && self.shutter_speed.is_none()
            && self.iso.is_none()
            && self.taken_at.is_none()
    }
}

pub fn read_exif(path: &Path) -> Option<ExifData> {
    let mut file = File::open(path).ok()?;
    let mut buf = vec![0u8; MAX_EXIF_READ_BYTES];
    let n = file.read(&mut buf).ok()?;
    buf.truncate(n);
    parse_exif_bytes(&buf)
}

pub fn parse_exif_bytes(bytes: &[u8]) -> Option<ExifData> {
    let tiff = extract_tiff_slice(bytes)?;
    parse_tiff(tiff)
}

fn extract_tiff_slice(bytes: &[u8]) -> Option<&[u8]> {
    if bytes.len() < 4 {
        return None;
    }

    // JPEG: SOI (FF D8)
    if bytes[0] == 0xFF && bytes[1] == 0xD8 {
        let mut pos = 2usize;
        while pos < bytes.len() {
            while pos < bytes.len() && bytes[pos] == 0xFF {
                pos += 1;
            }
            if pos >= bytes.len() {
                break;
            }
            let marker = bytes[pos];
            pos += 1;

            if marker == 0xDA || marker == 0xD9 {
                break;
            }
            if marker == 0x00 || marker == 0x01 || (0xD0..=0xD7).contains(&marker) {
                continue;
            }
            if pos + 2 > bytes.len() {
                break;
            }
            let seg_len = u16::from_be_bytes([bytes[pos], bytes[pos + 1]]) as usize;
            pos += 2;
            if seg_len < 2 || pos + (seg_len - 2) > bytes.len() {
                break;
            }
            let data = &bytes[pos..pos + seg_len - 2];
            pos += seg_len - 2;

            if marker == 0xE1 && data.starts_with(b"Exif\0\0") {
                return Some(&data[6..]);
            }
        }
        return None;
    }

    // WebP: RIFF....WEBP
    if bytes.len() >= 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        let mut pos = 12usize;
        while pos + 8 <= bytes.len() {
            let chunk_id = &bytes[pos..pos + 4];
            let size = u32::from_le_bytes([
                bytes[pos + 4],
                bytes[pos + 5],
                bytes[pos + 6],
                bytes[pos + 7],
            ]) as usize;
            pos += 8;
            if pos + size > bytes.len() {
                break;
            }
            let data = &bytes[pos..pos + size];
            if chunk_id == b"EXIF" {
                return Some(data.strip_prefix(b"Exif\0\0").unwrap_or(data));
            }
            pos += size + (size & 1);
        }
        return None;
    }

    // Direct TIFF header
    if &bytes[0..4] == b"II\x2A\x00" || &bytes[0..4] == b"MM\x00\x2A" {
        return Some(bytes);
    }

    None
}

#[derive(Clone, Copy)]
enum Endian {
    Little,
    Big,
}

impl Endian {
    fn u16(self, b: &[u8]) -> Option<u16> {
        let arr: [u8; 2] = b.get(0..2)?.try_into().ok()?;
        Some(match self {
            Endian::Little => u16::from_le_bytes(arr),
            Endian::Big => u16::from_be_bytes(arr),
        })
    }

    fn u32(self, b: &[u8]) -> Option<u32> {
        let arr: [u8; 4] = b.get(0..4)?.try_into().ok()?;
        Some(match self {
            Endian::Little => u32::from_le_bytes(arr),
            Endian::Big => u32::from_be_bytes(arr),
        })
    }
}

fn read_ifd_ascii(tiff: &[u8], endian: Endian, typ: u16, count: u32, raw4: &[u8]) -> Option<String> {
    if typ != 2 || count == 0 {
        return None;
    }
    let len = count as usize;
    let slice = if len <= 4 {
        raw4.get(0..len)?
    } else {
        let offset = endian.u32(raw4)? as usize;
        let end = offset.checked_add(len)?;
        tiff.get(offset..end)?
    };
    let trimmed = slice.split(|&b| b == 0).next().unwrap_or(slice);
    let s = String::from_utf8_lossy(trimmed).trim().to_string();
    if s.is_empty() {
        None
    } else {
        Some(s)
    }
}

fn read_ifd_rational(
    tiff: &[u8],
    endian: Endian,
    typ: u16,
    count: u32,
    raw4: &[u8],
) -> Option<(u32, u32)> {
    // 5 = RATIONAL (unsigned), 10 = SRATIONAL (signed, cast positive values)
    if (typ != 5 && typ != 10) || count == 0 {
        return None;
    }
    let offset = endian.u32(raw4)? as usize;
    let pair = tiff.get(offset..offset.checked_add(8)?)?;
    if typ == 5 {
        let num = endian.u32(&pair[0..4])?;
        let den = endian.u32(&pair[4..8])?;
        Some((num, den))
    } else {
        let num = endian.u32(&pair[0..4])? as i32;
        let den = endian.u32(&pair[4..8])? as i32;
        if num <= 0 || den <= 0 {
            return None;
        }
        Some((num as u32, den as u32))
    }
}

fn read_ifd_uint(tiff: &[u8], endian: Endian, typ: u16, count: u32, raw4: &[u8]) -> Option<u32> {
    if count == 0 {
        return None;
    }
    match typ {
        3 => {
            if count == 1 {
                endian.u16(&raw4[0..2]).map(u32::from)
            } else {
                let offset = endian.u32(raw4)? as usize;
                endian.u16(tiff.get(offset..offset + 2)?).map(u32::from)
            }
        }
        4 => {
            if count == 1 {
                endian.u32(raw4)
            } else {
                let offset = endian.u32(raw4)? as usize;
                endian.u32(tiff.get(offset..offset + 4)?)
            }
        }
        _ => None,
    }
}

fn format_decimal(val: f64) -> String {
    let rounded = (val * 10.0).round() / 10.0;
    if (rounded - rounded.round()).abs() < 0.05 {
        format!("{}", rounded.round() as i64)
    } else {
        format!("{:.1}", rounded)
    }
}

fn format_shutter(num: u32, den: u32) -> Option<String> {
    if num == 0 || den == 0 {
        return None;
    }
    if num < den {
        let recip = if den % num == 0 {
            den / num
        } else {
            ((den as f64) / (num as f64)).round().max(1.0) as u32
        };
        Some(format!("1/{} s", recip))
    } else {
        let secs = (num as f64) / (den as f64);
        Some(format!("{} s", format_decimal(secs)))
    }
}

fn format_exif_datetime(raw: &str) -> Option<String> {
    let s = raw.trim();
    if s.len() >= 10 && &s[4..5] == ":" && &s[7..8] == ":" {
        let mut out = String::with_capacity(s.len());
        out.push_str(&s[0..4]);
        out.push('-');
        out.push_str(&s[5..7]);
        out.push('-');
        out.push_str(&s[8..]);
        return Some(out);
    }
    if s.is_empty() {
        None
    } else {
        Some(s.to_string())
    }
}

fn combine_camera(make: Option<String>, model: Option<String>) -> Option<String> {
    match (make, model) {
        (Some(mk), Some(md)) => {
            if md.to_ascii_lowercase().starts_with(&mk.to_ascii_lowercase()) {
                Some(md)
            } else {
                Some(format!("{} {}", mk, md))
            }
        }
        (Some(mk), None) => Some(mk),
        (None, Some(md)) => Some(md),
        (None, None) => None,
    }
}

fn parse_tiff(tiff: &[u8]) -> Option<ExifData> {
    let header = tiff.get(0..8)?;
    let endian = match &header[0..4] {
        b"II\x2A\x00" => Endian::Little,
        b"MM\x00\x2A" => Endian::Big,
        _ => return None,
    };

    let ifd0_offset = endian.u32(&header[4..8])? as usize;
    let count0 = endian.u16(tiff.get(ifd0_offset..ifd0_offset.checked_add(2)?)?)? as usize;

    let mut make: Option<String> = None;
    let mut model: Option<String> = None;
    let mut ifd0_date: Option<String> = None;
    let mut exif_ifd_offset: Option<usize> = None;

    for i in 0..count0.min(256) {
        let entry_off = ifd0_offset + 2 + i * 12;
        let Some(entry) = tiff.get(entry_off..entry_off + 12) else {
            break;
        };
        let tag = endian.u16(&entry[0..2])?;
        let typ = endian.u16(&entry[2..4])?;
        let count = endian.u32(&entry[4..8])?;
        let raw4 = &entry[8..12];

        match tag {
            0x010F => make = read_ifd_ascii(tiff, endian, typ, count, raw4),
            0x0110 => model = read_ifd_ascii(tiff, endian, typ, count, raw4),
            0x0132 => ifd0_date = read_ifd_ascii(tiff, endian, typ, count, raw4),
            0x8769 => {
                if let Some(off) = read_ifd_uint(tiff, endian, typ, count, raw4) {
                    exif_ifd_offset = Some(off as usize);
                }
            }
            _ => {}
        }
    }

    let mut data = ExifData {
        camera: combine_camera(make, model),
        taken_at: ifd0_date.as_deref().and_then(format_exif_datetime),
        ..Default::default()
    };

    if let Some(exif_off) = exif_ifd_offset {
        if let Some(count_bytes) = tiff.get(exif_off..exif_off.saturating_add(2)) {
            if let Some(count_exif) = endian.u16(count_bytes) {
                let mut date_orig: Option<String> = None;
                for i in 0..(count_exif as usize).min(256) {
                    let entry_off = exif_off + 2 + i * 12;
                    let Some(entry) = tiff.get(entry_off..entry_off + 12) else {
                        break;
                    };
                    let (Some(tag), Some(typ), Some(count)) = (
                        endian.u16(&entry[0..2]),
                        endian.u16(&entry[2..4]),
                        endian.u32(&entry[4..8]),
                    ) else {
                        break;
                    };
                    let raw4 = &entry[8..12];

                    match tag {
                        0x829A => {
                            if let Some((n, d)) = read_ifd_rational(tiff, endian, typ, count, raw4) {
                                data.shutter_speed = format_shutter(n, d);
                            }
                        }
                        0x829D => {
                            if let Some((n, d)) = read_ifd_rational(tiff, endian, typ, count, raw4) {
                                if d > 0 && n > 0 {
                                    data.aperture =
                                        Some(format!("f/{}", format_decimal(n as f64 / d as f64)));
                                }
                            }
                        }
                        0x8827 => {
                            data.iso = read_ifd_uint(tiff, endian, typ, count, raw4);
                        }
                        0x9003 => {
                            date_orig = read_ifd_ascii(tiff, endian, typ, count, raw4);
                        }
                        0x920A => {
                            if let Some((n, d)) = read_ifd_rational(tiff, endian, typ, count, raw4) {
                                if d > 0 && n > 0 {
                                    data.focal_length =
                                        Some(format!("{} mm", format_decimal(n as f64 / d as f64)));
                                }
                            }
                        }
                        0xA434 => {
                            data.lens = read_ifd_ascii(tiff, endian, typ, count, raw4);
                        }
                        _ => {}
                    }
                }
                if let Some(dt) = date_orig.as_deref().and_then(format_exif_datetime) {
                    data.taken_at = Some(dt);
                }
            }
        }
    }

    if data.is_empty() {
        None
    } else {
        Some(data)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn push_ifd_entry(buf: &mut Vec<u8>, tag: u16, typ: u16, count: u32, val: [u8; 4], le: bool) {
        if le {
            buf.extend_from_slice(&tag.to_le_bytes());
            buf.extend_from_slice(&typ.to_le_bytes());
            buf.extend_from_slice(&count.to_le_bytes());
        } else {
            buf.extend_from_slice(&tag.to_be_bytes());
            buf.extend_from_slice(&typ.to_be_bytes());
            buf.extend_from_slice(&count.to_be_bytes());
        }
        buf.extend_from_slice(&val);
    }

    #[test]
    fn parses_synthetic_jpeg_app1_little_endian() {
        // Build minimal TIFF inside JPEG APP1
        let mut tiff = Vec::new();
        tiff.extend_from_slice(b"II\x2A\x00");
        tiff.extend_from_slice(&8u32.to_le_bytes()); // IFD0 at 8

        // IFD0: 3 entries (Make, Model, ExifIFD) -> 2 + 3*12 + 4 = 42 bytes => ends at 50
        let exif_ifd_off = 50u32;
        tiff.extend_from_slice(&3u16.to_le_bytes());

        // Make = "Canon\0" (6 bytes, stored later)
        // We'll place strings/rationals after ExifIFD.
        // ExifIFD has 5 entries: 2 + 5*12 + 4 = 66 bytes => ends at 116
        let data_off = 116u32;
        let make_bytes = b"Canon\0";
        let model_bytes = b"Canon EOS R6\0";
        let lens_bytes = b"RF50mm F1.8 STM\0";
        let date_bytes = b"2026:12:20 14:30:05\0";

        let make_off = data_off;
        let model_off = make_off + make_bytes.len() as u32;
        let lens_off = model_off + model_bytes.len() as u32;
        let date_off = lens_off + lens_bytes.len() as u32;
        let shutter_off = date_off + date_bytes.len() as u32;
        let aperture_off = shutter_off + 8;
        let focal_off = aperture_off + 8;

        push_ifd_entry(&mut tiff, 0x010F, 2, make_bytes.len() as u32, make_off.to_le_bytes(), true);
        push_ifd_entry(&mut tiff, 0x0110, 2, model_bytes.len() as u32, model_off.to_le_bytes(), true);
        push_ifd_entry(&mut tiff, 0x8769, 4, 1, exif_ifd_off.to_le_bytes(), true);
        tiff.extend_from_slice(&0u32.to_le_bytes());

        assert_eq!(tiff.len(), exif_ifd_off as usize);
        tiff.extend_from_slice(&6u16.to_le_bytes());
        // Wait: adjust data_off for 6 entries! 50 + 2 + 6*12 + 4 = 128
        // Let's fix offsets cleanly by resizing tiff with 6 entries instead:
        tiff.truncate(exif_ifd_off as usize);
        let data_off = exif_ifd_off + 2 + 6 * 12 + 4;
        let make_off = data_off;
        let model_off = make_off + make_bytes.len() as u32;
        let lens_off = model_off + model_bytes.len() as u32;
        let date_off = lens_off + lens_bytes.len() as u32;
        let shutter_off = date_off + date_bytes.len() as u32;
        let aperture_off = shutter_off + 8;
        let focal_off = aperture_off + 8;

        // Patch IFD0 string offsets
        tiff[10 + 8..10 + 12].copy_from_slice(&make_off.to_le_bytes());
        tiff[22 + 8..22 + 12].copy_from_slice(&model_off.to_le_bytes());

        tiff.extend_from_slice(&6u16.to_le_bytes());
        push_ifd_entry(&mut tiff, 0x829A, 5, 1, shutter_off.to_le_bytes(), true);
        push_ifd_entry(&mut tiff, 0x829D, 5, 1, aperture_off.to_le_bytes(), true);
        push_ifd_entry(&mut tiff, 0x8827, 3, 1, [160, 0, 0, 0], true); // ISO 160 (Wait: 160 = 0x00A0 -> [0xA0, 0x00, 0, 0])
        push_ifd_entry(&mut tiff, 0x9003, 2, date_bytes.len() as u32, date_off.to_le_bytes(), true);
        push_ifd_entry(&mut tiff, 0x920A, 5, 1, focal_off.to_le_bytes(), true);
        push_ifd_entry(&mut tiff, 0xA434, 2, lens_bytes.len() as u32, lens_off.to_le_bytes(), true);
        tiff.extend_from_slice(&0u32.to_le_bytes());

        assert_eq!(tiff.len(), make_off as usize);
        tiff.extend_from_slice(make_bytes);
        tiff.extend_from_slice(model_bytes);
        tiff.extend_from_slice(lens_bytes);
        tiff.extend_from_slice(date_bytes);
        // Shutter: 1/250
        tiff.extend_from_slice(&1u32.to_le_bytes());
        tiff.extend_from_slice(&250u32.to_le_bytes());
        // Aperture: 18/10 -> f/1.8
        tiff.extend_from_slice(&18u32.to_le_bytes());
        tiff.extend_from_slice(&10u32.to_le_bytes());
        // Focal: 50/1 -> 50 mm
        tiff.extend_from_slice(&50u32.to_le_bytes());
        tiff.extend_from_slice(&1u32.to_le_bytes());

        let mut jpeg = vec![0xFF, 0xD8, 0xFF, 0xE1];
        let seg_len = (2 + 6 + tiff.len()) as u16;
        jpeg.extend_from_slice(&seg_len.to_be_bytes());
        jpeg.extend_from_slice(b"Exif\0\0");
        jpeg.extend_from_slice(&tiff);
        jpeg.extend_from_slice(&[0xFF, 0xD9]);

        let parsed = parse_exif_bytes(&jpeg).expect("should parse synthetic jpeg exif");
        assert_eq!(parsed.camera.as_deref(), Some("Canon EOS R6"));
        assert_eq!(parsed.lens.as_deref(), Some("RF50mm F1.8 STM"));
        assert_eq!(parsed.focal_length.as_deref(), Some("50 mm"));
        assert_eq!(parsed.aperture.as_deref(), Some("f/1.8"));
        assert_eq!(parsed.shutter_speed.as_deref(), Some("1/250 s"));
        assert_eq!(parsed.iso, Some(160));
        assert_eq!(parsed.taken_at.as_deref(), Some("2026-12-20 14:30:05"));
    }

    #[test]
    fn parses_big_endian_tiff_and_rejects_non_exif_or_truncated() {
        let mut tiff = Vec::new();
        tiff.extend_from_slice(b"MM\x00\x2A");
        tiff.extend_from_slice(&8u32.to_be_bytes());
        tiff.extend_from_slice(&2u16.to_be_bytes());
        // Make = "FUJI" (inline 4 bytes) -> count 4
        push_ifd_entry(&mut tiff, 0x010F, 2, 4, *b"FUJI", false);
        // Model = "X100" (inline 4 bytes) -> count 4
        push_ifd_entry(&mut tiff, 0x0110, 2, 4, *b"X100", false);
        tiff.extend_from_slice(&0u32.to_be_bytes());

        let parsed = parse_exif_bytes(&tiff).expect("should parse big-endian tiff");
        assert_eq!(parsed.camera.as_deref(), Some("FUJI X100"));

        // Non-EXIF PNG bytes
        assert!(parse_exif_bytes(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR").is_none());
        // Truncated / malformed bytes must never panic
        assert!(parse_exif_bytes(&[0xFF, 0xD8, 0xFF, 0xE1, 0x00, 0x10, b'E', b'x']).is_none());
        assert!(parse_exif_bytes(b"II\x2A\x00\xFF\xFF\xFF\xFF").is_none());
    }
}
