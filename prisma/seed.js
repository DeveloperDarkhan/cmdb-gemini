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
    const indexExists = await esClient.indices.exists({ index: 'assets' });
    if (indexExists) {
      await esClient.indices.delete({ index: 'assets' });
      console.log('🗑️  Deleted existing ES index "assets"');
    }
  } catch (e) {
    console.log('⚠️  ES Index cleanup failed:', e.message);
  }

  // 2. Define Mock Data
  // 2. Define Mock Data - Big Migration
  const assets = [
    // Datacenters
    {
      name: 'DC-East-1',
      type: 'Datacenter',
      region: 'US-East',
      tags: ['production', 'physical'],
      details: { location: 'New York', capacity: 1000 },
    },
    {
      name: 'DC-West-1',
      type: 'Datacenter',
      region: 'US-West',
      tags: ['production', 'physical'],
      details: { location: 'San Francisco', capacity: 800 },
    },
    // Physical Servers
    {
      name: 'phys-srv-db-01',
      type: 'Server',
      region: 'US-East',
      tags: ['production', 'database', 'physical', 'dell'],
      details: { model: 'Dell PowerEdge R740', cpu: '2x Intel Xeon Gold', ram: '512GB' },
    },
    {
      name: 'phys-srv-app-01',
      type: 'Server',
      region: 'US-East',
      tags: ['production', 'app', 'physical', 'hp'],
      details: { model: 'HPE ProLiant DL380', cpu: '2x Intel Xeon Silver', ram: '256GB' },
    },
    // Virtual Machines
    {
      name: 'vm-analytics-01',
      type: 'VirtualMachine',
      region: 'US-East',
      tags: ['analytics', 'virtual', 'ubuntu'],
      details: { host: 'phys-srv-app-01', vcpu: 8, vram: '32GB' },
    },
    {
      name: 'vm-frontend-02',
      type: 'VirtualMachine',
      region: 'US-West',
      tags: ['frontend', 'virtual', 'nginx'],
      details: { host: 'phys-srv-web-01', vcpu: 4, vram: '16GB' },
    },
    // Kubernetes Clusters
    {
      name: 'k8s-prod-us-east',
      type: 'Kubernetes',
      region: 'US-East',
      tags: ['production', 'k8s', 'container'],
      details: { version: '1.29', nodes: 50, provider: 'EKS' },
    },
    {
      name: 'k8s-staging-eu',
      type: 'Kubernetes',
      region: 'Europe',
      tags: ['staging', 'k8s', 'container'],
      details: { version: '1.28', nodes: 10, provider: 'Self-Hosted' },
    },
    // Message Brokers
    {
      name: 'kafka-prod-cluster',
      type: 'MessageBroker',
      region: 'US-East',
      tags: ['production', 'kafka', 'streaming'],
      details: { version: '3.6.0', brokers: 3, retention: '7d' },
    },
    {
      name: 'rabbitmq-core',
      type: 'MessageBroker',
      region: 'US-West',
      tags: ['production', 'rabbitmq', 'queue'],
      details: { version: '3.12', mode: 'cluster' },
    },
    // Network Devices
    {
      name: 'core-switch-01',
      type: 'NetworkDevice',
      region: 'US-East',
      tags: ['network', 'cisco', 'core'],
      details: { model: 'Cisco Nexus 9000', ports: 48 },
    },
    // K8s Ingress
    {
      name: 'ingress-main',
      type: 'K8sIngress',
      region: 'US-East',
      tags: ['production', 'k8s', 'ingress', 'nginx'],
      details: { cluster: 'k8s-prod-us-east', host: 'api.company.com', class: 'nginx' },
    },
    {
      name: 'ingress-internal',
      type: 'K8sIngress',
      region: 'Europe',
      tags: ['staging', 'k8s', 'ingress'],
      details: { cluster: 'k8s-staging-eu', host: 'internal.company.local', class: 'alb' },
    },
    // K8s Deployments
    {
      name: 'backend-api',
      type: 'K8sDeployment',
      region: 'US-East',
      tags: ['production', 'k8s', 'deployment'],
      details: { cluster: 'k8s-prod-us-east', replicas: 3, image: 'api:v1.2.0' },
    },
    {
      name: 'frontend-web',
      type: 'K8sDeployment',
      region: 'US-East',
      tags: ['production', 'k8s', 'deployment'],
      details: { cluster: 'k8s-prod-us-east', replicas: 2, image: 'web:v2.0.1' },
    },
    // K8s Helm Releases
    {
      name: 'prometheus-stack',
      type: 'K8sHelmRelease',
      region: 'US-East',
      tags: ['production', 'k8s', 'helm', 'monitoring'],
      details: { cluster: 'k8s-prod-us-east', chart: 'kube-prometheus-stack', version: '45.0.0' },
    },
    {
      name: 'cert-manager',
      type: 'K8sHelmRelease',
      region: 'Europe',
      tags: ['staging', 'k8s', 'helm', 'security'],
      details: { cluster: 'k8s-staging-eu', chart: 'cert-manager', version: '1.12.0' },
    },
    // K8s Pods
    {
      name: 'backend-api-7f8b9c-1',
      type: 'K8sPod',
      region: 'US-East',
      tags: ['production', 'k8s', 'pod'],
      details: { cluster: 'k8s-prod-us-east', status: 'Running', ip: '10.244.0.5' },
    },
    {
      name: 'backend-api-7f8b9c-2',
      type: 'K8sPod',
      region: 'US-East',
      tags: ['production', 'k8s', 'pod'],
      details: { cluster: 'k8s-prod-us-east', status: 'Running', ip: '10.244.0.6' },
    },
    // K8s Services
    {
      name: 'backend-svc',
      type: 'K8sService',
      region: 'US-East',
      tags: ['production', 'k8s', 'service'],
      details: { cluster: 'k8s-prod-us-east', type: 'ClusterIP', port: 8080 },
    },
    {
      name: 'frontend-svc',
      type: 'K8sService',
      region: 'US-East',
      tags: ['production', 'k8s', 'service'],
      details: { cluster: 'k8s-prod-us-east', type: 'LoadBalancer', port: 80 },
    },
    // DNS Records
    {
      name: 'api.company.com',
      type: 'DNSRecord',
      region: 'Global',
      tags: ['dns', 'public', 'route53', 'production'],
      details: { zone: 'company.com', type: 'A', value: '1.2.3.4', provider: 'AWS Route53', isPrivate: false },
    },
    {
      name: 'internal.company.local',
      type: 'DNSRecord',
      region: 'US-East',
      tags: ['dns', 'private', 'route53', 'staging'],
      details: { zone: 'company.local', type: 'CNAME', value: 'ingress-internal', provider: 'AWS Route53', isPrivate: true },
    },
    {
      name: 'cdn.company.com',
      type: 'DNSRecord',
      region: 'Global',
      tags: ['dns', 'public', 'cloudflare'],
      details: { zone: 'company.com', type: 'CNAME', value: 'd123.cloudfront.net', provider: 'CloudFlare', isPrivate: false },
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
