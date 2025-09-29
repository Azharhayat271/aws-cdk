import { Construct } from 'constructs';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { Duration, RemovalPolicy } from 'aws-cdk-lib';

export class NewsQueues extends Construct {
  readonly mainQueue: sqs.Queue;
  readonly dlqQueue: sqs.Queue;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.dlqQueue = new sqs.Queue(this, 'DLQQueue', {
      retentionPeriod: Duration.days(4),
      removalPolicy: RemovalPolicy.DESTROY,
    });

    this.mainQueue = new sqs.Queue(this, 'MainQueue', {
      visibilityTimeout: Duration.seconds(60),
      retentionPeriod: Duration.days(4),
      deadLetterQueue: {
        maxReceiveCount: 5,
        queue: this.dlqQueue,
      },
      removalPolicy: RemovalPolicy.DESTROY,
    });
  }
}
