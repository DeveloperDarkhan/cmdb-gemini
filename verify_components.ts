import { PrismaClient } from '@prisma/client';
import { Client } from '@elastic/elasticsearch';
import { Queue, Worker } from 'bullmq';

const prisma = new PrismaClient();
const esClient = new Client({ node: process.env.ELASTICSEARCH_NODE || 'http://localhost:9200' });
const redisConfig = { connection: { host: 'localhost', port: 6379 } };

async function verifyPostgres() {
  console.log('\n🐘 Testing PostgreSQL Persistence...');
  const testId = 'test-pg-persistence';
  try {
    // Cleanup
    await prisma.asset.deleteMany({ where: { id: testId } }).catch(() => {});

    // Create
    await prisma.asset.create({
      data: {
        id: testId,
        name: 'Postgres-Test-Asset',
        type: 'Test',
        region: 'Global',
        tags: ['test'],
        details: {},
      },
    });
    console.log('   ✅ Created asset in Postgres');

    // Read
    const readBack = await prisma.asset.findUnique({ where: { id: testId } });
    if (readBack && readBack.name === 'Postgres-Test-Asset') {
      console.log('   ✅ Read back asset from Postgres successfully');
    } else {
      throw new Error('Data mismatch');
    }
  } catch (e) {
    console.error('   ❌ Postgres Test Failed:', e.message);
    process.exit(1);
  }
}

async function verifyElasticsearch() {
  console.log('\n🔎 Testing Elasticsearch Search...');
  const testId = 'test-es-sync';
  try {
    // Index directly to test ES capability (ignoring app sync for this isolated test)
    await esClient.index({
      index: 'assets',
      id: testId,
      document: {
        id: testId,
        name: 'Elasticsearch-Test-Asset',
        type: 'Test',
        region: 'Global',
        tags: ['search-test'],
        details: {},
      },
      refresh: true, // Force refresh to make it searchable immediately
    });
    console.log('   ✅ Indexed document in Elasticsearch');

    // Search
    const result = await esClient.search({
      index: 'assets',
      query: { match: { name: 'Elasticsearch-Test-Asset' } },
    });

    const total = typeof result.hits.total === 'number' ? result.hits.total : result.hits.total?.value;

    if (total && total > 0) {
      console.log('   ✅ Found document via Search API');
    } else {
      throw new Error('Document not found in search results');
    }
  } catch (e) {
    console.error('   ❌ Elasticsearch Test Failed:', e.message);
    process.exit(1);
  }
}

async function verifyRedis() {
  console.log('\n🔴 Testing Redis Queue...');
  const queueName = 'verify-queue';
  const queue = new Queue(queueName, redisConfig);
  
  try {
    // Add Job
    await queue.add('test-job', { message: 'Hello Redis' });
    console.log('   ✅ Pushed job to Redis Queue');

    // Process Job
    return new Promise((resolve, reject) => {
      const worker = new Worker(queueName, async (job) => {
        if (job.data.message === 'Hello Redis') {
          console.log('   ✅ Worker processed job successfully');
          resolve(true);
        }
      }, redisConfig);

      worker.on('failed', (job, err) => {
        console.error('   ❌ Worker failed:', err);
        reject(err);
      });
      
      // Timeout if not processed
      setTimeout(() => {
        reject(new Error('Worker timed out'));
      }, 5000);
    });
  } catch (e) {
    console.error('   ❌ Redis Test Failed:', e.message);
    process.exit(1);
  } finally {
    await queue.close();
  }
}

async function main() {
  console.log('🚀 Starting Component Verification...');
  await verifyPostgres();
  await verifyElasticsearch();
  await verifyRedis();
  console.log('\n✨ All components verified successfully!');
  await prisma.$disconnect();
}

main();
