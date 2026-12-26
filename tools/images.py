"""Prepare bounded WebP previews. The source image is never copied to the site."""
from io import BytesIO
from pathlib import Path

THUMB = (580, 390)
READING = (1520, 2000)
EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}


def compressed(image, bounds, quality):
    from PIL import Image

    copy = image.copy()
    copy.thumbnail(bounds, Image.Resampling.LANCZOS)
    data = BytesIO()
    copy.save(data, format="WEBP", quality=quality, method=6)
    return data.getvalue()


def encode(path: Path):
    from PIL import Image, ImageOps

    if not path.is_file() or path.suffix.lower() not in EXTENSIONS:
        raise ValueError(f"仅支持本地 PNG/JPG/WebP 文件，找不到 {path}")
    with Image.open(path) as raw:
        if raw.width * raw.height > 50_000_000 or raw.format not in ("PNG", "JPEG", "WEBP"):
            raise ValueError(f"图片过大或格式不匹配 {path.name}")
        image = ImageOps.exif_transpose(raw).convert("RGBA")
        opaque = Image.new("RGB", image.size, "white")
        opaque.paste(image, mask=image.getchannel("A"))
        return compressed(opaque, THUMB, 85), compressed(opaque, READING, 91)


def make_images(source: Path, target: Path, number: int):
    small, large = encode(source)
    target.mkdir(exist_ok=True, parents=True)
    (target / f"{number}-sm.webp").write_bytes(small)
    (target / f"{number}.webp").write_bytes(large)
    return len(small), len(large)
