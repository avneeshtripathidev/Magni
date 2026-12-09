import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const region = process.env.AWS_REGION || 'ap-southeast-2';

const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

const clientConfig = { region };
if (accessKeyId && secretAccessKey) {
  clientConfig.credentials = { accessKeyId, secretAccessKey };
}

const rawClient = new DynamoDBClient(clientConfig);

export const dynamoDocClient = DynamoDBDocumentClient.from(rawClient, {
  marshallOptions: {
    removeUndefinedValues: true,
    convertEmptyValues: false,
  },
});

export const DYNAMODB_TABLES = {
  PUBLIC_BOOKING: process.env.DYNAMODB_PUBLIC_BOOKING_TABLE || 'magnevents-public-booking',
  PRIVATE_ARTIST: process.env.DYNAMODB_PRIVATE_ARTIST_TABLE || 'magnevents-private-artist',
  PRIVATE_ADMIN: process.env.DYNAMODB_PRIVATE_ADMIN_TABLE || 'magnevents-private-admin',
};
