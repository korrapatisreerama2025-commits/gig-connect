"""Pluggable file storage adapter: local disk (dev) or S3-compatible object storage (prod)."""
import os
from pathlib import Path
from typing import Optional

from app.core.config import settings


def storage_mode() -> str:
    if settings.STORAGE_PROVIDER.lower() == "s3" and settings.S3_BUCKET:
        return "s3"
    return "local"


def upload_bytes(data: bytes, key: str, content_type: str = "application/octet-stream") -> str:
    if storage_mode() == "s3":
        try:
            import boto3  # optional production dependency

            client = boto3.client(
                "s3",
                region_name=settings.S3_REGION,
                endpoint_url=settings.S3_ENDPOINT_URL or None,
                aws_access_key_id=settings.S3_ACCESS_KEY_ID,
                aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
            )
            client.put_object(
                Bucket=settings.S3_BUCKET,
                Key=key,
                Body=data,
                ContentType=content_type,
            )
            if settings.S3_PUBLIC_BASE_URL:
                return f"{settings.S3_PUBLIC_BASE_URL.rstrip('/')}/{key}"
            return f"https://{settings.S3_BUCKET}.s3.{settings.S3_REGION}.amazonaws.com/{key}"
        except ImportError as exc:
            raise RuntimeError(
                "STORAGE_PROVIDER=s3 requires 'boto3'. Install it with: pip install boto3"
            ) from exc

    abs_path = Path(settings.UPLOAD_DIR) / key
    os.makedirs(abs_path.parent, exist_ok=True)
    abs_path.write_bytes(data)
    return f"/api/files/{key}"


def delete_object(key: str) -> Optional[bool]:
    if storage_mode() == "s3":
        try:
            import boto3

            client = boto3.client(
                "s3",
                region_name=settings.S3_REGION,
                endpoint_url=settings.S3_ENDPOINT_URL or None,
                aws_access_key_id=settings.S3_ACCESS_KEY_ID,
                aws_secret_access_key=settings.S3_SECRET_ACCESS_KEY,
            )
            client.delete_object(Bucket=settings.S3_BUCKET, Key=key)
            return True
        except Exception:
            return False

    abs_path = Path(settings.UPLOAD_DIR) / key
    if abs_path.exists():
        abs_path.unlink()
        return True
    return False
