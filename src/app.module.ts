import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SearchModule } from './search/search.module';
import { AssetsController } from './assets.controller';

@Module({
  imports: [SearchModule],
  controllers: [AppController, AssetsController],
  providers: [AppService],
})
export class AppModule {}
