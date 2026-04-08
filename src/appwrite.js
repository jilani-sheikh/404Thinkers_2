import { Client, Account, Databases, Teams } from "appwrite";

const client = new Client()
  .setEndpoint('https://sgp.cloud.appwrite.io/v1')
  .setProject('69d50a7800066318e093');

const account = new Account(client);
const databases = new Databases(client);
const teams = new Teams(client);

const APPWRITE_CONFIG = {
  databaseId: '69d5e2db0000be8f3e7e',
  appointmentsCollectionId: 'appointments',
  hospitalStatsCollectionId: 'hospital_stats',
};

export { client, account, databases, teams, APPWRITE_CONFIG };
