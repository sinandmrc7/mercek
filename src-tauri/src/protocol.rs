use crate::media::{mime_for_path, parse_byte_range, AllowedRoots, MediaKind, classify_extension};
use crate::thumbs;
use std::path::PathBuf;
use std::sync::Arc;
use tauri::http::{header, Request, Response, StatusCode};
use tokio::io::{AsyncReadExt, AsyncSeekExt};
use tokio::sync::Semaphore;

const MAX_VIDEO_CHUNK: u64 = 2 * 1024 * 1024;
const SMALL_UNRANGED_LIMIT: u64 = 8 * 1024 * 1024;

pub async fn handle_protocol_request(
    request: Request<Vec<u8>>,
    allowed_roots: AllowedRoots,
    thumb_sem: Arc<Semaphore>,
) -> Response<Vec<u8>> {
    if request.method() == tauri::http::Method::OPTIONS {
        return Response::builder()
            .status(StatusCode::NO_CONTENT)
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .header(header::ACCESS_CONTROL_ALLOW_METHODS, "GET, OPTIONS")
            .header(header::ACCESS_CONTROL_ALLOW_HEADERS, "Range, Content-Type")
            .header(
                header::ACCESS_CONTROL_EXPOSE_HEADERS,
                "Content-Range, Content-Length, Accept-Ranges",
            )
            .body(Vec::new())
            .unwrap();
    }

    let uri_str = request.uri().to_string();
    let parsed_res = url::Url::parse(&uri_str)
        .or_else(|_| url::Url::parse(&format!("http://mercek.localhost{}", uri_str)));
    let Ok(parsed) = parsed_res else {
        return text_response(StatusCode::BAD_REQUEST, "Geçersiz istek adresi");
    };

    let Some((_, path_str)) = parsed.query_pairs().find(|(k, _)| k == "path") else {
        return text_response(StatusCode::BAD_REQUEST, "Dosya yolu eksik");
    };

    let file_path = PathBuf::from(path_str.into_owned());
    if !allowed_roots.is_path_allowed(&file_path) {
        return text_response(StatusCode::FORBIDDEN, "Erişim izni yok");
    }

    if !file_path.is_file() {
        return text_response(StatusCode::NOT_FOUND, "Dosya bulunamadı");
    }

    match parsed.path() {
        "/thumb" => match thumbs::get_or_generate_thumb(file_path, thumb_sem).await {
            Ok((bytes, mime)) => Response::builder()
                .status(StatusCode::OK)
                .header(header::CONTENT_TYPE, mime)
                .header(header::CONTENT_LENGTH, bytes.len().to_string())
                .header(header::CACHE_CONTROL, "public, max-age=86400")
                .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                .body(bytes)
                .unwrap_or_else(|_| text_response(StatusCode::INTERNAL_SERVER_ERROR, "Yanıt hatası")),
            Err(err) => text_response(StatusCode::UNPROCESSABLE_ENTITY, &err),
        },
        "/media" => serve_media(&request, &file_path).await,
        _ => text_response(StatusCode::NOT_FOUND, "Bilinmeyen uç nokta"),
    }
}

async fn serve_media(request: &Request<Vec<u8>>, file_path: &PathBuf) -> Response<Vec<u8>> {
    let Ok(meta) = tokio::fs::metadata(file_path).await else {
        return text_response(StatusCode::NOT_FOUND, "Dosya okunamadı");
    };
    let file_len = meta.len();
    let mime = mime_for_path(file_path);

    if let Some(range_val) = request.headers().get(header::RANGE) {
        let Ok(range_str) = range_val.to_str() else {
            return text_response(StatusCode::RANGE_NOT_SATISFIABLE, "Geçersiz aralık");
        };

        let Some((start, end)) = parse_byte_range(range_str, file_len, MAX_VIDEO_CHUNK) else {
            return Response::builder()
                .status(StatusCode::RANGE_NOT_SATISFIABLE)
                .header(header::CONTENT_RANGE, format!("bytes */{}", file_len))
                .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                .body(Vec::new())
                .unwrap();
        };

        let len = (end - start + 1) as usize;
        let Ok(mut file) = tokio::fs::File::open(file_path).await else {
            return text_response(StatusCode::INTERNAL_SERVER_ERROR, "Dosya açılamadı");
        };
        if file.seek(std::io::SeekFrom::Start(start)).await.is_err() {
            return text_response(StatusCode::INTERNAL_SERVER_ERROR, "Konumlama hatası");
        }
        let mut buf = vec![0u8; len];
        if file.read_exact(&mut buf).await.is_err() {
            return text_response(StatusCode::INTERNAL_SERVER_ERROR, "Okuma hatası");
        }

        return Response::builder()
            .status(StatusCode::PARTIAL_CONTENT)
            .header(header::CONTENT_TYPE, mime)
            .header(header::CONTENT_RANGE, format!("bytes {}-{}/{}", start, end, file_len))
            .header(header::CONTENT_LENGTH, len.to_string())
            .header(header::ACCEPT_RANGES, "bytes")
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .header(
                header::ACCESS_CONTROL_EXPOSE_HEADERS,
                "Content-Range, Content-Length, Accept-Ranges",
            )
            .body(buf)
            .unwrap_or_else(|_| text_response(StatusCode::INTERNAL_SERVER_ERROR, "Yanıt hatası"));
    }

    let is_video = matches!(classify_extension(file_path), Some((MediaKind::Video, _)));
    if is_video && file_len > SMALL_UNRANGED_LIMIT {
        // Serve initial 2 MiB slice with 206 so multi-GB videos never load whole file at once
        let end = (MAX_VIDEO_CHUNK - 1).min(file_len - 1);
        let len = (end + 1) as usize;
        let Ok(mut file) = tokio::fs::File::open(file_path).await else {
            return text_response(StatusCode::INTERNAL_SERVER_ERROR, "Dosya açılamadı");
        };
        let mut buf = vec![0u8; len];
        if file.read_exact(&mut buf).await.is_err() {
            return text_response(StatusCode::INTERNAL_SERVER_ERROR, "Okuma hatası");
        }
        return Response::builder()
            .status(StatusCode::PARTIAL_CONTENT)
            .header(header::CONTENT_TYPE, mime)
            .header(header::CONTENT_RANGE, format!("bytes 0-{}/{}", end, file_len))
            .header(header::CONTENT_LENGTH, len.to_string())
            .header(header::ACCEPT_RANGES, "bytes")
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .header(
                header::ACCESS_CONTROL_EXPOSE_HEADERS,
                "Content-Range, Content-Length, Accept-Ranges",
            )
            .body(buf)
            .unwrap_or_else(|_| text_response(StatusCode::INTERNAL_SERVER_ERROR, "Yanıt hatası"));
    }

    match tokio::fs::read(file_path).await {
        Ok(bytes) => Response::builder()
            .status(StatusCode::OK)
            .header(header::CONTENT_TYPE, mime)
            .header(header::CONTENT_LENGTH, bytes.len().to_string())
            .header(header::ACCEPT_RANGES, "bytes")
            .header(header::CACHE_CONTROL, "private, max-age=3600")
            .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
            .header(
                header::ACCESS_CONTROL_EXPOSE_HEADERS,
                "Content-Range, Content-Length, Accept-Ranges",
            )
            .body(bytes)
            .unwrap_or_else(|_| text_response(StatusCode::INTERNAL_SERVER_ERROR, "Yanıt hatası")),
        Err(e) => text_response(StatusCode::INTERNAL_SERVER_ERROR, &format!("Okuma hatası: {}", e)),
    }
}

fn text_response(status: StatusCode, msg: &str) -> Response<Vec<u8>> {
    Response::builder()
        .status(status)
        .header(header::CONTENT_TYPE, "text/plain; charset=utf-8")
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
        .body(msg.as_bytes().to_vec())
        .unwrap()
}

#[cfg(test)]
mod tests {
    #[test]
    fn custom_protocol_uris_parse_across_windows_and_linux_origins() {
        let win_uri = "http://mercek.localhost/media?path=C%3A%5CResim%5Cfoto.png";
        let lin_uri = "mercek://localhost/media?path=%2Ftmp%2Ffoto.png";

        let w = url::Url::parse(win_uri).unwrap();
        let l = url::Url::parse(lin_uri).unwrap();

        assert_eq!(w.path(), "/media");
        assert_eq!(l.path(), "/media");
        assert_eq!(
            l.query_pairs().find(|(k, _)| k == "path").unwrap().1,
            "/tmp/foto.png"
        );
    }
}
