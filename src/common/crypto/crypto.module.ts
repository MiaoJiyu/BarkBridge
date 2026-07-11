import { Global, Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { AesService } from './aes.service'

@Global()
@Module({
  imports: [ConfigModule],
  providers: [AesService],
  exports: [AesService],
})
export class CryptoModule {}
