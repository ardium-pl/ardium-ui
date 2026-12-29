import { Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideKbdDefaults } from './kbd.defaults';
import { ArdiumKbdPipe } from './kbd.pipe';

function createPipe(...providers: Provider[]): ArdiumKbdPipe {
  // the pipe uses inject(), so it has to be created by Angular
  TestBed.configureTestingModule({ providers: [ArdiumKbdPipe, ...providers] });
  return TestBed.inject(ArdiumKbdPipe);
}

describe('KbdPipe', () => {
  it('should create an instance', () => {
    expect(createPipe()).toBeTruthy();
  });
  it('should return a value', () => {
    expect(createPipe().transform('1', true)).toBe('1');
  });
  it('should use the short name by default', () => {
    const pipe = createPipe();
    expect(pipe.transform('Control')).toBe(pipe.transform('Control', true));
    expect(pipe.transform('Control')).not.toBe(pipe.transform('Control', false));
  });
  it('should use the full name if set in the defaults', () => {
    const pipe = createPipe(provideKbdDefaults({ full: true }));
    expect(pipe.transform('Control')).toBe(pipe.transform('Control', false));
  });
});
