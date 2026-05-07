import { Injectable, inject } from '@angular/core';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly demoData = inject(DemoDataService);

  resumenGeneral() {
    return this.demoData.resumenGeneral();
  }
}
