"""Google Cloud Storage utilities."""

from google.api_core import exceptions as google_exceptions
from google.cloud import storage


def create_bucket_if_not_exists(
    bucket_name: str, project: str, location: str
) -> storage.Bucket:
    """
    Create a Google Cloud Storage bucket if it doesn't exist.

    Args:
        bucket_name: Name of the bucket to create
        project: Google Cloud project ID
        location: Google Cloud region (e.g., us-central1)

    Returns:
        The bucket instance
    """
    storage_client = storage.Client(project=project)

    try:
        bucket = storage_client.get_bucket(bucket_name)
        print(f"✓ Using existing bucket: {bucket_name}")
    except google_exceptions.NotFound:
        print(f"Creating new bucket: {bucket_name}")
        bucket = storage_client.create_bucket(
            bucket_name,
            project=project,
            location=location,
        )
        print(f"✓ Created new bucket: {bucket_name}")

    return bucket