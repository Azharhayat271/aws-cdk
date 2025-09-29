import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { RemovalPolicy } from 'aws-cdk-lib';

export class NewsBucket extends Construct {
  readonly bucket: s3.Bucket;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    this.bucket = new s3.Bucket(this, 'NewsStorageBucket', {
      removalPolicy: RemovalPolicy.DESTROY, // DEV only
      autoDeleteObjects: true,
    });
  }
}
