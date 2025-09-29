import { Construct } from 'constructs';
import * as lambda from 'aws-cdk-lib/aws-lambda-nodejs';
import * as path from 'path';
import * as events from 'aws-cdk-lib/aws-events';
import * as targets from 'aws-cdk-lib/aws-events-targets';
import * as s3n from 'aws-cdk-lib/aws-s3-notifications';
import * as sources from 'aws-cdk-lib/aws-lambda-event-sources';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Duration } from 'aws-cdk-lib';

interface NewsLambdasProps {
  bucket: s3.Bucket;
  mainQueue: sqs.Queue;
  table: dynamodb.Table;
}

export class NewsLambdas extends Construct {
  readonly fetchNewsLambda: lambda.NodejsFunction;
  readonly s3ToSqsLambda: lambda.NodejsFunction;
  readonly r2Lambda: lambda.NodejsFunction;

  constructor(scope: Construct, id: string, props: NewsLambdasProps) {
    super(scope, id);

    const { bucket, mainQueue, table } = props;

    // -------- FetchNewsLambda (writes to S3) --------
    this.fetchNewsLambda = new lambda.NodejsFunction(this, 'FetchNewsLambda', {
      entry: path.join(__dirname, '../../lamdas/R1/app.ts'),
      handler: 'handler',
      environment: {
        BUCKET_NAME: bucket.bucketName,
        NEWS_API_KEY: '1c4aa68407464e37948d3d290c5c1b6b',
      },
      timeout: Duration.seconds(30),
    });
    bucket.grantWrite(this.fetchNewsLambda);

    new events.Rule(this, 'DailyScheduleRule', {
      schedule: events.Schedule.cron({ minute: '0', hour: '6' }),
      targets: [new targets.LambdaFunction(this.fetchNewsLambda)],
    });

    // -------- S3 → SQS Lambda --------
    this.s3ToSqsLambda = new lambda.NodejsFunction(this, 'S3ToSqsLambda', {
      entry: path.join(__dirname, '../../lamdas/R1/src/s3ToSqs.ts'),
      handler: 'handler',
      timeout: Duration.seconds(30),
      memorySize: 256,
      environment: {
        BUCKET_NAME: bucket.bucketName,
        SQS_URL: mainQueue.queueUrl,
      },
    });
    bucket.grantRead(this.s3ToSqsLambda);
    mainQueue.grantSendMessages(this.s3ToSqsLambda);

    bucket.addEventNotification(
      s3.EventType.OBJECT_CREATED,
      new s3n.LambdaDestination(this.s3ToSqsLambda),
    );

    // -------- R2 Lambda (SQS → DynamoDB) --------
    this.r2Lambda = new lambda.NodejsFunction(this, 'R2Lambda', {
      entry: path.join(__dirname, '../../lamdas/R2/app.ts'),
      handler: 'handler',
      timeout: Duration.seconds(30),
      memorySize: 512,
      environment: {
        DDB_TABLE_NAME: table.tableName,
      },
    });

    mainQueue.grantConsumeMessages(this.r2Lambda);
    table.grantWriteData(this.r2Lambda);
    bucket.grantRead(this.r2Lambda); // 👈 MISSING BEFORE

    this.r2Lambda.addEventSource(new sources.SqsEventSource(mainQueue, {
      batchSize: 5,
      enabled: true,
    }));
  }
}
