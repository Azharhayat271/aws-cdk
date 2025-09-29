import { Stack, StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { NewsBucket } from './constructs/bucket';
import { NewsQueues } from './constructs/queues';
import { NewsTable } from './constructs/dynamodb';
import { NewsLambdas } from './constructs/lambdas';
import { Monitoring } from './constructs/monitering';

export class HelloCdkStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const bucket = new NewsBucket(this, 'NewsBucket').bucket;
    const { mainQueue, dlqQueue } = new NewsQueues(this, 'NewsQueues');
    const table = new NewsTable(this, 'NewsTable').table;

    const lambdas = new NewsLambdas(this, 'NewsLambdas', {
      bucket,
      mainQueue,
      table,
    });

    new Monitoring(this, 'Monitoring', {
      dlqQueue,
      r2Lambda: lambdas.r2Lambda,
    });
  }
}
