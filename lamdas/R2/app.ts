import { SQSEvent } from 'aws-lambda';
import AWS from 'aws-sdk';

const s3 = new AWS.S3();
const ddb = new AWS.DynamoDB.DocumentClient();

export const handler = async (event: SQSEvent) => {
  for (const rec of event.Records) {
    const { bucket, key } = JSON.parse(rec.body);

    const obj = await s3.getObject({ Bucket: bucket, Key: key }).promise();
    const body = obj.Body?.toString('utf-8') || '';
    let newsArray;

    try {
      newsArray = JSON.parse(body);
    } catch (err) {
      console.error(`Failed to parse JSON from ${key}`, err);
      continue;
    }

    if (!Array.isArray(newsArray)) {
      console.error(`Expected array but got ${typeof newsArray} in ${key}`);
      continue;
    }

    for (const article of newsArray) {
      const articleId = article.id || `${Date.now()}-${Math.random()}`; // fallback id
      const source = article.source?.name || 'UNKNOWN';

      const item = {
        PK: `NEWS#${source}`,
        SK: `ARTICLE#${articleId}`,
        title: article.title,
        description: article.description,
        url: article.url,
        publishedAt: article.publishedAt,
        raw: article, // store full record for flexibility
        createdAt: new Date().toISOString(),
      };

      await ddb.put({
        TableName: process.env.DDB_TABLE_NAME!,
        Item: item,
      }).promise();
    }
  }
};
