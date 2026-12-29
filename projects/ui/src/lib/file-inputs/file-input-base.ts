import { isPlatformBrowser } from '@angular/common';
import {
  computed,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnInit,
  output,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { ValidationErrors } from '@angular/forms';

import {
  BooleanLike,
  coerceBooleanProperty,
  coerceNumberProperty,
  FileSystemMethod,
  FileSystemService,
  FileSystemStartDirectory,
  NumberLike,
} from '@ardium-pl/devkit';
import { isDefined } from 'simple-bool';
import { _FormFieldComponentBase } from '../_internal/form-field-component';
import { ArdFormValueControl } from '../_internal/utils/signal-forms';
import { mergeErrors } from '../_internal/validation/validation-errors';
import { Nullable } from '../types/utility.types';
import { _FileInputBaseDefaults } from './file-input-base.defaults';
import { FileInputFailedUpload, FileInputFailedUploadReason, FileInputFileTypes } from './file-input-types';

@Directive()
export abstract class _FileInputComponentBase
  extends _FormFieldComponentBase
  implements OnInit, Omit<ArdFormValueControl<File | File[] | null>, 'readonly' | 'disabled'>
{
  private readonly _platformId = inject(PLATFORM_ID);

  protected override readonly _DEFAULTS!: _FileInputBaseDefaults;

  constructor(defaults: _FileInputBaseDefaults) {
    super(defaults);

    effect(() => {
      this._validateWrittenValue();
    });
    effect(() => {
      this._updateElementValue();
    });
    effect(() => {
      // the last selection does not matter anymore if the value was changed programmatically
      if (this.value() !== this._valueAfterSelection) {
        this._rejectedFiles.set([]);
      }
    });
  }

  private readonly _fileSystemService = inject(FileSystemService);

  abstract readonly componentId: string;

  readonly fileInputEl = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  override ngOnInit(): void {
    super.ngOnInit();
    if (!isPlatformBrowser(this._platformId)) return;

    if (!(window.File && window.FileReader && window.Blob)) {
      console.error(
        new Error(
          `ARD-FT${this.componentId}0: Cannot use Ardium UI file features because this browser does not support file handling!`
        )
      );
    }
  }

  //! appearance
  readonly compact = input<boolean, BooleanLike>(false, { transform: v => coerceBooleanProperty(v) });

  //! settings
  readonly multiple = input<boolean, BooleanLike>(false, { transform: v => coerceBooleanProperty(v) });
  readonly maxLength = input<number | undefined, NumberLike>(0, { transform: v => coerceNumberProperty(v, 0) });
  /**
   * @deprecated Use `[maxLength]` instead.
   */
  readonly maxFiles = input<undefined, never>(undefined, { transform: () => undefined });

  readonly fileLimit = computed<number>(() =>
    this.multiple() ? (this.maxLength() && this.maxLength()! > 1 ? this.maxLength()! : Infinity) : 1
  );

  readonly blockAfterUpload = input<boolean, BooleanLike>(false, { transform: v => coerceBooleanProperty(v) });

  readonly shouldBeBlocked = computed<boolean>(
    () => this.disabled() || this.readonly() || (this.blockAfterUpload() && isDefined(this.value()))
  );

  readonly maxFileSizeBytes = input<Nullable<number>, any>(null, { transform: v => coerceNumberProperty(v, null) });

  readonly accept = input<string | string[]>('*');
  readonly directoryId = input<Nullable<string>>(undefined);
  readonly startDirectory = input<Nullable<FileSystemStartDirectory>>(undefined);
  readonly fileTypes = input<Nullable<FileInputFileTypes>>(undefined);

  readonly acceptString = computed<string>(() => {
    const types = this.fileTypes();
    if (types) {
      const acceptEntries: string[] = [];
      for (const type of types) {
        if (type.accept) {
          for (const mimeType in type.accept) {
            const extensions = type.accept[mimeType];
            if (extensions && extensions.length > 0) {
              acceptEntries.push(...extensions);
            }
          }
        }
      }
      return acceptEntries.join(',');
    }

    const accept = this.accept();
    if (Array.isArray(accept)) {
      return accept.join(',');
    }

    return accept;
  });

  readonly acceptedMimeTypes = computed<{ mimeType: string; extensions: Set<string> }[] | null>(() => {
    const types = this.fileTypes();
    if (types) {
      const mimeTypes: { mimeType: string; extensions: Set<string> }[] = [];
      for (const type of types) {
        if (type.accept) {
          for (const mimeType in type.accept) {
            mimeTypes.push({ mimeType, extensions: new Set(type.accept[mimeType]) });
          }
        }
      }
      return mimeTypes;
    }
    return null;
  });

  //! value
  readonly value = model<File | File[] | null>(null);
  protected readonly _valueAsArray = computed<File[] | null>(() => {
    const v = this.value();
    if (v === null) return null;
    if (v instanceof File) return [v];
    return v;
  });

  //! validation
  /** Files rejected during the last selection. They never become a part of the value. */
  protected readonly _rejectedFiles = signal<FileInputFailedUpload[]>([]);

  private _valueAfterSelection: File | File[] | null = null;

  private _setRejectedFiles(files: FileInputFailedUpload[]): void {
    this._valueAfterSelection = this.value();
    this._rejectedFiles.set(files);
    this._revalidate();
  }
  /**
   * Discards the user's input which did not become a part of the value. Called by Signal Forms when the field is reset.
   */
  reset(): void {
    this._onControlReset();
    this._revalidate();
  }

  protected override _onControlReset(): void {
    this._rejectedFiles.set([]);
  }
  protected override _getParseErrors(): ValidationErrors | null {
    return this._getFailedFilesErrors(this._rejectedFiles());
  }
  protected override _getValidationErrors(value: any): ValidationErrors | null {
    const files: File[] = (Array.isArray(value) ? value : [value]).filter(v => v instanceof File);
    const failedFiles = this._filterFilesOnValueChange(files).failedFiles;
    if (this._isShowingValue(value)) {
      failedFiles.push(...this._rejectedFiles());
    }
    return this._getFailedFilesErrors(failedFiles);
  }
  private _getFailedFilesErrors(failedFiles: FileInputFailedUpload[]): ValidationErrors | null {
    const Reason = FileInputFailedUploadReason;
    const tooMany = failedFiles.filter(v => v.reason === Reason.TooManyFiles);
    const tooBig = failedFiles.filter(v => v.reason === Reason.FileTooBig);
    const wrongType = failedFiles.filter(v => v.reason !== Reason.TooManyFiles && v.reason !== Reason.FileTooBig);

    return mergeErrors(
      tooMany.length > 0
        ? { maxlength: { requiredLength: this.fileLimit(), actualLength: this.fileLimit() + tooMany.length } }
        : null,
      tooBig.length > 0
        ? { fileMaxSize: { requiredMaxSize: this.maxFileSizeBytes(), actualSizes: tooBig.map(v => v.file.size) } }
        : null,
      wrongType.length > 0 ? { fileType: { accept: this.acceptString(), invalidFiles: wrongType.map(v => v.file.name) } } : null
    );
  }

  private _setValue(v: File | File[] | null): void {
    if (!isDefined(v)) {
      this.value.set(null);
      return;
    }
    if (v instanceof File) {
      if (this.multiple()) {
        this.value.set([v]);
      } else {
        this.value.set(v);
      }
      return;
    }
    if (this.multiple()) {
      this.value.set(v.length > 0 ? v.slice(0, this.fileLimit()) : null);
    } else {
      this.value.set(v.length > 0 ? v[0] : null);
    }
  }

  readonly dragFilesEvent = output<File[]>({ alias: 'dragFiles' });
  readonly failedUploadEvent = output<FileInputFailedUpload[]>({ alias: 'failedUpload' });

  protected _valueBeforeInit: File[] | null = null;
  private _validateWrittenValue(): void {
    const v = this.value();
    if (!isDefined(v)) return;
    if (v instanceof File) return;
    if (Array.isArray(v) && v.every(file => file instanceof File)) {
      if (!this.multiple() && v.length > 1) {
        console.warn(
          `ARD-WA${this.componentId}1: <ard-file-input> received an array of files but the 'multiple' input is not set to true. Only the first file will be used.`
        );
        this.value.set([v[0]]);
      }
      return;
    }
    console.error(new Error(`ARD-FT${this.componentId}1: <ard-file-input>'s value must be a File, an array of Files, or null.`));
    this.value.set(null);
  }

  openBrowseDialog(): void {
    if (this.disabled() || this.readonly()) return;
    // use FileSystemAPI if supported & needed
    if (
      this._fileSystemService.isFileSystemAPISupported('showOpenFilePicker') &&
      (this.directoryId() || this.startDirectory() || this.fileTypes())
    ) {
      this._isFilePickerOpen = true;

      this._fileSystemService
        .requestFileUpload({
          method: FileSystemMethod.PreferFileSystem,
          multiple: this.multiple(),
          directoryId: this.directoryId() ?? undefined,
          startDirectory: this.startDirectory() ?? undefined,
          types: this.fileTypes() ?? undefined,
          accept: this.accept() === '*' ? undefined : this.accept(),
        })
        .then(fileOrFiles => {
          this._isFilePickerOpen = false;
          if (!fileOrFiles) {
            this._setRejectedFiles([]);
            this.value.set(null);
            return;
          }
          const { acceptedFiles, failedFiles } = this._filterFilesOnValueChange(
            Array.isArray(fileOrFiles) ? fileOrFiles : [fileOrFiles]
          );

          if (failedFiles.length > 0) {
            this.failedUploadEvent.emit(failedFiles);
          }
          this._setValue(acceptedFiles);
          this._setRejectedFiles(failedFiles);
        });
      return;
    }
    // else use the old-school method by clicking directly on the input
    this._isFilePickerOpen = true;
    this.fileInputEl()?.nativeElement.click();
  }

  //! temporary value
  //for drag event handling
  protected readonly _draggedFiles = signal<number | null>(null);
  private readonly _isDragover = signal<boolean>(false);

  //! view state
  readonly currentViewState = computed<'idle' | 'dragover' | 'uploaded'>(() => {
    if (this._isDragover()) return 'dragover';
    return this.value() ? 'uploaded' : 'idle';
  });

  //! event handlers
  onDragover(event: DragEvent): void {
    event.preventDefault();
    if (this.shouldBeBlocked()) {
      if (!event.dataTransfer) return;

      event.dataTransfer.dropEffect = 'none';
      return;
    }
    if (this.currentViewState() === 'dragover') return;

    this._draggedFiles.set(this._countDragenterFiles(event.dataTransfer));

    if (!this._draggedFiles()) return;

    this._isDragover.set(true);
  }
  onDragleave(): void {
    if (this.shouldBeBlocked()) return;

    this._isDragover.set(false);
  }
  onDrop(event: DragEvent): void {
    event.preventDefault();
    this._isDragover.set(false);
    this._draggedFiles.set(null);

    if (this.shouldBeBlocked()) return;

    const filelist = event.dataTransfer?.files;
    if (!filelist) {
      return;
    }
    const files = Array.from(filelist);
    if (!files) {
      return;
    }
    const { acceptedFiles, failedFiles } = this._filterFilesOnValueChange(files);

    if (acceptedFiles.length > 0) {
      this.dragFilesEvent.emit(acceptedFiles);
    }
    if (failedFiles.length > 0) {
      this.failedUploadEvent.emit(failedFiles);
    }

    this._setValue(acceptedFiles);
    this._setRejectedFiles(failedFiles);
    this._emitTouched();
  }
  onFileInputChange(): void {
    this._isFilePickerOpen = false;
    this._isDragover.set(false);
    this._draggedFiles.set(null);
    const files = Array.from(this.fileInputEl()?.nativeElement.files ?? []);
    const { acceptedFiles, failedFiles } = this._filterFilesOnValueChange(files);

    if (failedFiles.length > 0) {
      this.failedUploadEvent.emit(failedFiles);
    }
    this._setValue(acceptedFiles);
    this._setRejectedFiles(failedFiles);
  }
  onFileInputCancel(): void {
    this._isFilePickerOpen = false;
    // allows getting rid of the errors without having to select a valid file
    this._setRejectedFiles([]);
  }

  //! touched event handling
  private _isFilePickerOpen = false;

  override onFocus(event: FocusEvent): void {
    if (this.disabled() || this.readonly()) return;
    if (this._isFilePickerOpen) {
      setTimeout(() => {
        this._emitTouched();
      }, 200);
    }
    this._isFilePickerOpen = false;

    super.onFocus(event);
  }
  override onBlur(event: FocusEvent): void {
    if (this.disabled() || this.readonly()) return;
    super.onBlur(event);

    this._shouldEmitTouched = !this._isFilePickerOpen;
  }

  //! helpers
  private _filterFilesOnValueChange(files: File[]): { acceptedFiles: File[]; failedFiles: FileInputFailedUpload[] } {
    const acceptedFiles: File[] = [];
    const failedFiles: FileInputFailedUpload[] = [];
    const acceptedMimeTypes = this.acceptedMimeTypes();
    if (acceptedMimeTypes) {
      let mimeTypeMatched = false;
      fileLoop: for (const file of files) {
        const { shouldAccept, reason } = this._filterFilesBasedOnSizeAndCount(file, acceptedFiles.length);
        if (!shouldAccept) {
          failedFiles.push({ file, reason: reason! });
          continue;
        }

        mimeTypeMatched = false;
        for (const mimeTypeObj of acceptedMimeTypes) {
          if (isMimeTypeMatching(file, mimeTypeObj.mimeType)) {
            mimeTypeMatched = true;

            const extension = '.' + file.name.split('.').pop()?.toLowerCase();
            if (mimeTypeObj.extensions.size === 0 || mimeTypeObj.extensions.has('*') || mimeTypeObj.extensions.has(extension)) {
              acceptedFiles.push(file);
              continue fileLoop;
            }
          }
        }
        if (!mimeTypeMatched) {
          failedFiles.push({ file, reason: FileInputFailedUploadReason.InvalidMimeType });
        } else {
          failedFiles.push({ file, reason: FileInputFailedUploadReason.MimeTypeFoundButExtensionNotAllowed });
        }
      }
    } else {
      const accept = this.accept();
      let acceptEntries: string[] = [];
      if (Array.isArray(accept)) {
        acceptEntries = accept.map(e => e.trim().toLowerCase());
      } else {
        acceptEntries = accept.split(',').map(e => e.trim().toLowerCase());
      }
      if (typeof accept === 'string' && accept === '*') {
        for (const file of files) {
          const { shouldAccept, reason } = this._filterFilesBasedOnSizeAndCount(file, acceptedFiles.length);
          if (!shouldAccept) {
            failedFiles.push({ file, reason: reason! });
            continue;
          }

          acceptedFiles.push(file);
        }
      } else {
        fileLoop: for (const file of files) {
          const { shouldAccept, reason } = this._filterFilesBasedOnSizeAndCount(file, acceptedFiles.length);
          if (!shouldAccept) {
            failedFiles.push({ file, reason: reason! });
            continue;
          }

          const extension = '.' + file.name.split('.').at(-1)?.toLowerCase();
          for (const entry of acceptEntries) {
            if (extension === entry || (entry.includes('/') && isMimeTypeMatching(file, entry))) {
              acceptedFiles.push(file);
              continue fileLoop;
            }
          }
          failedFiles.push({ file, reason: FileInputFailedUploadReason.InvalidExtension });
        }
      }
    }
    return { acceptedFiles: acceptedFiles, failedFiles };
  }
  private _filterFilesBasedOnSizeAndCount(
    file: File,
    existingFileCount: number
  ): { shouldAccept: boolean; reason?: FileInputFailedUploadReason } {
    // check count
    if (existingFileCount >= this.fileLimit()) {
      return { shouldAccept: false, reason: FileInputFailedUploadReason.TooManyFiles };
    }
    // check size
    if (file.size > 0 && this.maxFileSizeBytes() !== null && file.size > this.maxFileSizeBytes()!) {
      return { shouldAccept: false, reason: FileInputFailedUploadReason.FileTooBig };
    }
    // all good
    return { shouldAccept: true };
  }
  protected _countDragenterFiles(data: DataTransfer | null): number | null {
    if (!data) return null;

    return Array.from(data.items).filter(item => item.kind === 'file').length;
  }

  protected _updateElementValue(): void {
    if (!isPlatformBrowser(this._platformId)) return;
    const v = this._valueAsArray();

    const inputEl = this.fileInputEl()?.nativeElement;
    if (!inputEl) return;
    if (!v) {
      inputEl.value = '';
      return;
    }

    const dataTransfer = new DataTransfer();
    for (const file of v) {
      dataTransfer.items.add(file);
    }
    inputEl.files = dataTransfer.files;
  }
}

function isMimeTypeMatching(file: File, mimeType: string): boolean {
  if (mimeType === '*') return true;
  if (mimeType.endsWith('/*')) {
    const prefix = mimeType.slice(0, -2);
    return file.type.startsWith(prefix);
  }
  return file.type === mimeType;
}
