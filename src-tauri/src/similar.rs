//! Benzer fotoğrafları bulma: küçük resimlerden algısal özet çıkarıp gruplar.

use crate::thumbs;
use image::imageops::FilterType;
use serde::Serialize;
use std::path::PathBuf;
use std::sync::Arc;
use tokio::sync::Semaphore;

/// 128 bitlik özette izin verilen en büyük fark. Seri çekim ve yeniden kaydedilmiş
/// kopyalar bunun altında, aynı mekânda farklı kareler üstünde kalır.
const MAX_HASH_DISTANCE: u32 = 14;
const MAX_COLOR_DISTANCE: i32 = 36;
const MAX_ASPECT_DIFF: f32 = 0.04;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SimilarProgress {
    pub done: usize,
    pub total: usize,
}

#[derive(Debug, Clone)]
pub struct Fingerprint {
    pub path: String,
    hash: u128,
    color: [i32; 3],
    aspect: f32,
    pixels: u64,
    size: u64,
}

impl Fingerprint {
    fn from_image(path: String, img: &image::DynamicImage, pixels: u64, size: u64) -> Self {
        let gray = img.resize_exact(9, 9, FilterType::Triangle).to_luma8();
        let at = |x: u32, y: u32| gray.get_pixel(x, y).0[0] as i32;
        let mut hash = 0u128;
        for y in 0..8 {
            for x in 0..8 {
                // Küçük eşik, düz alanlardaki sıkıştırma gürültüsünün biti çevirmesini önler.
                hash = (hash << 1) | u128::from(at(x + 1, y) > at(x, y) + 2);
                hash = (hash << 1) | u128::from(at(x, y + 1) > at(x, y) + 2);
            }
        }
        let avg = img.resize_exact(1, 1, FilterType::Triangle).to_rgb8();
        let px = avg.get_pixel(0, 0).0;
        Self {
            path,
            hash,
            color: [px[0] as i32, px[1] as i32, px[2] as i32],
            aspect: img.width() as f32 / img.height().max(1) as f32,
            pixels,
            size,
        }
    }

    fn is_similar(&self, other: &Self) -> bool {
        (self.aspect / other.aspect - 1.0).abs() <= MAX_ASPECT_DIFF
            && (self.hash ^ other.hash).count_ones() <= MAX_HASH_DISTANCE
            && self
                .color
                .iter()
                .zip(other.color)
                .all(|(a, b)| (a - b).abs() <= MAX_COLOR_DISTANCE)
    }
}

/// Her grupta en yüksek çözünürlüklü (eşitse en büyük) dosya başta gelir.
pub fn group_similar(prints: &[Fingerprint]) -> Vec<Vec<String>> {
    let mut used = vec![false; prints.len()];
    let mut groups = Vec::new();
    for i in 0..prints.len() {
        if used[i] {
            continue;
        }
        // Zincirleme büyümeyi önlemek için her aday yalnız grubun ilk üyesiyle kıyaslanır.
        let mut members = vec![&prints[i]];
        for j in (i + 1)..prints.len() {
            if !used[j] && prints[i].is_similar(&prints[j]) {
                used[j] = true;
                members.push(&prints[j]);
            }
        }
        if members.len() > 1 {
            members.sort_by_key(|p| std::cmp::Reverse((p.pixels, p.size)));
            groups.push(members.into_iter().map(|p| p.path.clone()).collect());
        }
    }
    groups
}

pub async fn fingerprint(path: PathBuf, sem: Arc<Semaphore>) -> Option<Fingerprint> {
    let (bytes, _) = thumbs::get_or_generate_thumb(path.clone(), sem).await.ok()?;
    tokio::task::spawn_blocking(move || {
        let img = image::load_from_memory(&bytes).ok()?;
        let pixels = imagesize::size(&path)
            .map(|d| d.width as u64 * d.height as u64)
            .unwrap_or(0);
        let size = std::fs::metadata(&path).map(|m| m.len()).unwrap_or(0);
        Some(Fingerprint::from_image(
            path.to_string_lossy().into_owned(),
            &img,
            pixels,
            size,
        ))
    })
    .await
    .ok()
    .flatten()
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{DynamicImage, ImageBuffer, Rgb};

    fn scene(w: u32, h: u32, phase: f32) -> DynamicImage {
        DynamicImage::ImageRgb8(ImageBuffer::from_fn(w, h, |x, y| {
            let (fx, fy) = (x as f32 / w as f32, y as f32 / h as f32);
            let v = ((fx * 9.0 + phase).sin() * (fy * 7.0 + phase * 2.0).cos() * 90.0 + 128.0) as u8;
            Rgb([v, v / 2 + 40, 200 - v / 2])
        }))
    }

    fn print(name: &str, img: &DynamicImage, size: u64) -> Fingerprint {
        let pixels = img.width() as u64 * img.height() as u64;
        Fingerprint::from_image(name.to_string(), img, pixels, size)
    }

    #[test]
    fn resized_copies_group_together_with_largest_first() {
        let prints = [
            print("small", &scene(320, 240, 0.0), 10),
            print("other", &scene(640, 480, 1.7), 10),
            print("large", &scene(640, 480, 0.0), 10),
            print("cropped-aspect", &scene(480, 480, 0.0), 10),
        ];
        assert_eq!(group_similar(&prints), vec![vec!["large", "small"]]);
    }

    #[test]
    fn unique_photos_produce_no_groups() {
        let prints = [
            print("a", &scene(320, 240, 0.0), 1),
            print("b", &scene(320, 240, 1.7), 1),
        ];
        assert!(group_similar(&prints).is_empty());
    }
}
