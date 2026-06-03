import { DeleteObjectCommand, GetObjectCommand, NoSuchKey, PutObjectCommand, S3ServiceException } from "@aws-sdk/client-s3";
import { client } from "../config/s3";

const bucketName = 'posmart-bucket'

export async function replaceObject(oldName: string, newName: string, blob: Buffer | Uint8Array, contentType: string) {
  const exists = await getObject(oldName)
  if (exists) {
    await deleteObject(oldName)
  }
  return await addObject(newName, contentType, blob)
}

export async function getObject(name: string) {
  try {
    const response = await client.send(
      new GetObjectCommand({
        Bucket: bucketName,
        Key: name,
      }),
    );
    return await response.Body?.transformToString();
  } catch (caught) {
    if (caught instanceof NoSuchKey) {
      return null;
    } else if (caught instanceof S3ServiceException) {
      throw new Error(`Error getting object "${name}" from "${bucketName}": ${caught.message}`);
    }
    throw caught;
  }
}

export async function deleteObject(name: string) {
  try {
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucketName,
        Key: name,
      }),
    );
    console.log(`The object "${name}" from bucket "${bucketName}" was deleted, or it didn't exist.`);
  } catch (caught) {
    if (caught instanceof S3ServiceException && caught.name === "NoSuchKey") {
      return;
    } else if (caught instanceof S3ServiceException && caught.name === "NoSuchBucket") {
      throw new Error(`Bucket "${bucketName}" does not exist.`);
    } else if (caught instanceof S3ServiceException) {
      throw new Error(`Error deleting object "${name}" from "${bucketName}": ${caught.message}`);
    }
    throw caught;
  }
}

export async function addObject(name: string, contentType: string,blob?: Buffer | Uint8Array) {
  if (!blob) {
    return undefined;
  }

  try {
    await client.send(new PutObjectCommand({
      Bucket: bucketName,
      Key: name,
      Body: blob,
      ContentType: contentType,
    }));
    return `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${name}`;
  } catch (caught) {
    if (caught instanceof S3ServiceException && caught.name === "EntityTooLarge") {
      throw new Error(`Object "${name}" is too large. Maximum size is 5GB.`);
    } else if (caught instanceof S3ServiceException) {
      throw new Error(`Error uploading object "${name}" to "${bucketName}": ${caught.message}`);
    }
    throw caught;
  }
}