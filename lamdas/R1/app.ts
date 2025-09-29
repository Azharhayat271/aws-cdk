import axios from 'axios';
import { S3 } from 'aws-sdk';

const s3 = new S3();
const bucketName = process.env.BUCKET_NAME!;
const apiKey = process.env.NEWS_API_KEY!;
const topic = 'cricket';

exports.handler = async () => {
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  const url = `https://newsapi.org/v2/everything?q=${topic}&from=${yesterday}&to=${yesterday}&sortBy=popularity&apiKey=${apiKey}`;

  try {
    const response = await axios.get(url);
    const data = response.data;

    const key = `cricket-news-${yesterday}.json`;
    await s3.putObject({
      Bucket: bucketName,
      Key: key,
      Body: JSON.stringify(data),
      ContentType: 'application/json'
    }).promise();

    console.log(`Saved news to ${key}`);
  } catch (error) {
    console.error('Error fetching or saving news:', error);
    throw error;
  }
};
