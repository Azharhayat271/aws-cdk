import { S3Event } from 'aws-lambda';
import AWS from 'aws-sdk';

const sqs = new AWS.SQS();

export const handler = async (event: S3Event) => {
  for (const rec of event.Records) {
    const bucket = rec.s3.bucket.name;
    const key = decodeURIComponent(rec.s3.object.key.replace(/\+/g, ' '));

    await sqs.sendMessage({
      QueueUrl: process.env.SQS_URL!,
      MessageBody: JSON.stringify({ bucket, key }),
    }).promise();
  }
};
