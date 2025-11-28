import { Controller, Get, Post, Body, Query, Delete, Param } from '@nestjs/common';
import { SearchService } from './search/search.service';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

@Controller('assets')
export class AssetsController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  async findAll(@Query('q') query?: string) {
    if (query) {
      return this.searchService.searchAssets(query);
    }
    return prisma.asset.findMany();
  }

  @Get(':type')
  async findByType(@Param('type') type: string) {
    // Map frontend route params to DB types if necessary, or just query directly
    // Simple mapping for now: 'servers' -> 'Server', 'k8s' -> 'K8sCluster'
    const typeMap: Record<string, string> = {
      'servers': 'Server',
      'vms': 'VirtualMachine',
      'datacenters': 'Datacenter',
      'k8s': 'Kubernetes',
      'k8s-ingress': 'K8sIngress',
      'k8s-deployments': 'K8sDeployment',
      'k8s-helm': 'K8sHelmRelease',
      'k8s-pods': 'K8sPod',
      'k8s-services': 'K8sService',
      'network-devices': 'NetworkDevice',
      'brokers': 'MessageBroker',
      'dns': 'DNSRecord'
    };
    
    const dbType = typeMap[type.toLowerCase()] || type;
    
    return prisma.asset.findMany({
      where: {
        type: {
          equals: dbType,
          mode: 'insensitive'
        }
      }
    });
  }

  @Post()
  async create(@Body() createAssetDto: any) {
    const asset = await prisma.asset.create({
      data: createAssetDto,
    });
    
    // Sync to ES
    await this.searchService.indexAsset({
      id: asset.id,
      name: asset.name,
      type: asset.type,
      region: asset.region,
      tags: asset.tags,
      details: asset.details,
    });

    return asset;
  }
}
