import { S3Client } from "@aws-sdk/client-s3";
import dotenv from 'dotenv'

dotenv.config()

const accessKey = process.env.AWS_ACCESS_KEY_ID ? process.env.AWS_ACCESS_KEY_ID : ''
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY ? process.env.AWS_SECRET_ACCESS_KEY : ''
const region = process.env.AWS_REGION ? process.env.AWS_REGION : 'us-east-1'

export const client = new S3Client({
  region: region,
  credentials: {
    accessKeyId: accessKey,
    secretAccessKey: secretAccessKey,
  }
})