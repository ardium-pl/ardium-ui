import { Component, OnDestroy, OnInit, signal } from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-progress-bar',
  templateUrl: './progress-bar.page.html',
  styleUrls: ['./progress-bar.page.scss'],
})
export class ProgressBarPage implements OnInit, OnDestroy {
  readonly currentProgress = signal(-17);
  readonly currentBuffer = signal(-7);

  private readonly _timeouts: ReturnType<typeof setTimeout>[] = [];

  private _createTimeout(fn: (modif: number) => void) {
    const randomModifier = 200 + Math.random() * 300;
    const timeoutId = setTimeout(() => {
      fn(randomModifier);
      this._createTimeout(fn);
    }, randomModifier);
    this._timeouts.push(timeoutId);
  }

  ngOnInit(): void {
    this._createTimeout(modif => {
      if (this.currentProgress() > 100) {
        this.currentProgress.set(-17);
        this.currentBuffer.set(-7);
      }
      this.currentProgress.update(v => v + ((1000 + Math.random() * 8000) * modif) / 1_000_000);
    });
    this._createTimeout(modif => {
      this.currentBuffer.update(v => v + (((1000 + Math.random() * 7500) * modif) / 1_000_000) * 1.1);
    });
  }

  ngOnDestroy(): void {
    for (const timeoutId of this._timeouts) {
      clearTimeout(timeoutId);
    }
    this._timeouts.length = 0;
  }
}
