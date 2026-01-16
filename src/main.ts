import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors(); // 允許跨域，前端測試用
  await app.listen(3000);
  console.log('Server running on http://localhost:3000');
}
bootstrap();