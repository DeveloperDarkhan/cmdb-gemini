const { PrismaClient } = require('@prisma/client');
const { Client } = require('@elastic/elasticsearch');

const prisma = new PrismaClient({});
const esClient = new Client({ node: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200' });

async function main() {
  console.log('🌱 Starting seeding (JS)...');

  // 1. Clean up existing data
  try {
    await prisma.finding.deleteMany();
    await prisma.asset.deleteMany();
  } catch (e) {
    console.log('⚠️  Cleanup failed:', e.message);
  }
  
  // Optional: Clean ES index
  try {
    await esClient.deleteByQuery({
      index: 'assets',
      query: { match_all: {} }
    });
  } catch (e) {
    console.log('⚠️  ES Index might not exist yet, skipping cleanup');
  }

  // 2. Define Mock Data
  const assets = [
    {
      name: 'DC-East-1',
      type: 'Datacenter',
      region: 'US-East',
      tags: ['production', 'physical'],
      details: { location: 'New York', capacity: 1000 },
    },
    {
      name: 'srv-prod-db-01',
      type: 'Server',
      region: 'US-East',
      tags: ['production', 'database', 'sql'],
      details: { os: 'Ubuntu 22.04', cpu: 64, ram: 256 },
    },
    {
      name: 'srv-prod-app-01',
      type: 'Server',
      region: 'US-East',
      tags: ['production', 'app', 'web'],
      details: { os: 'Ubuntu 22.04', cpu: 16, ram: 32 },
    },
    {
      name: 'fw-edge-01',
      type: 'NetworkDevice',
      region: 'US-West',
      tags: ['security', 'firewall', 'cisco'],
      details: { model: 'Firepower 2100', firmware: '7.2' },
    },
    {
      name: 'k8s-cluster-alpha',
      type: 'K8sCluster',
      region: 'Europe',
      tags: ['staging', 'k8s'],
      details: { version: '1.28', nodes: 5 },
    },
  ];

  // 3. Insert into DB and Sync to ES
  for (const assetData of assets) {
    const asset = await prisma.asset.create({
      data: assetData,
    });
    console.log(`✅ Created Asset: ${asset.name} (${asset.id})`);

    // Simulate the Event-Driven Sync
    try {
      await esClient.index({
        index: 'assets',
        id: asset.id,
        document: {
          id: asset.id,
          name: asset.name,
          type: asset.type,
          region: asset.region,
          tags: asset.tags,
          details: asset.details,
        },
      });
      console.log(`   ↳ Synced to Elasticsearch`);
    } catch (e) {
      console.error(`   ❌ Failed to sync to ES: ${e.message}`);
    }
  }

  console.log('✅ Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
