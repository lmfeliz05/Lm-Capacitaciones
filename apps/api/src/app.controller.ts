import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class AppController {
  @Get()
  getHealth() {
    return {
      service: 'LM Capacitaciones API',
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }
}
