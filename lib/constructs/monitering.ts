import { Construct } from 'constructs';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as cw from 'aws-cdk-lib/aws-cloudwatch';
import * as cw_actions from 'aws-cdk-lib/aws-cloudwatch-actions';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as lambda from 'aws-cdk-lib/aws-lambda';

interface MonitoringProps {
  dlqQueue: sqs.Queue;
  r2Lambda: lambda.Function;
}

export class Monitoring extends Construct {
  readonly alertsTopic: sns.Topic;

  constructor(scope: Construct, id: string, props: MonitoringProps) {
    super(scope, id);

    const { dlqQueue, r2Lambda } = props;

    this.alertsTopic = new sns.Topic(this, 'AlertsTopic', {
      displayName: `${id}-alerts-topic`,
    });

    const dlqMessagesMetric = dlqQueue.metricApproximateNumberOfMessagesVisible();
    const dlqAlarm = new cw.Alarm(this, 'DLQHasMessagesAlarm', {
      metric: dlqMessagesMetric,
      threshold: 0.5,
      evaluationPeriods: 1,
      datapointsToAlarm: 1,
      comparisonOperator: cw.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cw.TreatMissingData.NOT_BREACHING,
    });
    dlqAlarm.addAlarmAction(new cw_actions.SnsAction(this.alertsTopic));

    const r2ErrorsMetric = r2Lambda.metricErrors();
    const r2ErrorsAlarm = new cw.Alarm(this, 'R2LambdaErrorsAlarm', {
      metric: r2ErrorsMetric,
      threshold: 0.5,
      evaluationPeriods: 1,
      datapointsToAlarm: 1,
      comparisonOperator: cw.ComparisonOperator.GREATER_THAN_THRESHOLD,
      treatMissingData: cw.TreatMissingData.NOT_BREACHING,
    });
    r2ErrorsAlarm.addAlarmAction(new cw_actions.SnsAction(this.alertsTopic));
  }
}
