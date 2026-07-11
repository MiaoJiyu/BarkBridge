import { NestFactory } from '@nestjs/core'
import { ValidationPipe, RequestMethod } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AppModule } from './app.module'
import { ResponseInterceptor } from './common/exception/response.interceptor'
import { HttpExceptionFilter } from './common/exception/http-exception.filter'
import { validateConfig } from './config/validation'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)

  const config = app.get(ConfigService)
  validateConfig(config)

  const origins = config.get<string[]>('corsOrigins') || []
  app.enableCors({
    origin: origins.length ? origins : true,
    credentials: true,
  })

  const prefix = config.get<string>('apiPrefix') || 'api/v1'
  app.setGlobalPrefix(prefix, {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  })

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      skipMissingProperties: false,
    }),
  )
  app.useGlobalInterceptors(new ResponseInterceptor())
  app.useGlobalFilters(new HttpExceptionFilter())

  const port = config.get<number>('port') || 3000
  await app.listen(port)
  console.log(`🚀 BarkBridge 后端已启动: http://localhost:${port}/${prefix}`)
}

bootstrap().catch((err) => {
  console.error('应用启动失败:', err)
  process.exit(1)
})
