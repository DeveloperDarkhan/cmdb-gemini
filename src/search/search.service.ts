import { Injectable, OnModuleInit } from '@nestjs/common';
import { ElasticsearchService } from '@nestjs/elasticsearch';

export interface AssetSearchBody {
  id: string;
  name: string;
  type: string;
  region: string;
  tags: string[];
  details: any;
}

@Injectable()
export class SearchService implements OnModuleInit {
  private readonly index = 'assets';

  constructor(private readonly elasticsearchService: ElasticsearchService) {}

  async onModuleInit() {
    const indexExists = await this.elasticsearchService.indices.exists({
      index: this.index,
    });

    if (!indexExists) {
      await this.elasticsearchService.indices.create({
        index: this.index,
        mappings: {
          properties: {
            name: { type: 'text', analyzer: 'standard' },
            type: { type: 'keyword' },
            region: { type: 'keyword' },
            tags: { type: 'keyword' },
            details: { type: 'object' }, // Dynamic mapping for details
          },
        },
      });
    }
  }

  async indexAsset(asset: AssetSearchBody) {
    return this.elasticsearchService.index({
      index: this.index,
      id: asset.id,
      document: asset,
    });
  }

  async searchAssets(query: string) {
    const result = await this.elasticsearchService.search({
      index: this.index,
      query: {
        multi_match: {
          query,
          fields: ['name^3', 'tags', 'details.*'],
          fuzziness: 'AUTO',
        },
      },
    });

    return result.hits.hits.map((hit) => hit._source);
  }

  async removeAsset(id: string) {
    await this.elasticsearchService.delete({
      index: this.index,
      id,
    });
  }
}
