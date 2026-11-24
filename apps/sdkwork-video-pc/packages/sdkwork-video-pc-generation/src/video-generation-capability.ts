import type {
  SdkworkGenerationAssetAspectRatio,
} from './generation-asset-config';

/**
 * Vendor-published generation constraints for one video model.
 *
 * The vendor rules live in `sdkwork-generations-provider-adapter`
 * (`vendor.rs::video_duration_rule` / `video_aspect_ratios`); this module
 * mirrors them so the composer only offers values the dispatch layer accepts.
 * A mismatch is not cosmetic: the default composer duration (5s) is rejected by
 * vendors with a discrete duration set, so every generation would fail before
 * reaching the vendor.
 */
export type VideoGenerationAspectRatio = SdkworkGenerationAssetAspectRatio;

export interface VideoGenerationModelDescriptor {
  id?: string;
  catalogKey?: string;
  model?: string;
  name?: string;
  displayName?: string;
  vendorCode?: string;
  vendorName?: string;
  apiFormat?: string;
}

export interface VideoDurationCapability {
  /** Exact durations the vendor accepts; empty when the vendor accepts a range. */
  readonly discrete: readonly number[];
  /** Inclusive range bounds the vendor accepts. */
  readonly min: number;
  readonly max: number;
}

const DEFAULT_DURATION_CAPABILITY: VideoDurationCapability = {
  discrete: [],
  min: 3,
  max: 15,
};

const ALL_ASPECT_RATIOS: readonly VideoGenerationAspectRatio[] = ['16:9', '1:1', '9:16'];
const LANDSCAPE_PORTRAIT_RATIOS: readonly VideoGenerationAspectRatio[] = ['16:9', '9:16'];

/** Duration options the composer may offer for the model, in ascending order. */
export function resolveVideoDurationOptions(
  model: VideoGenerationModelDescriptor | null | undefined,
): readonly number[] {
  const capability = resolveVideoDurationCapability(model);
  if (capability.discrete.length > 0) {
    return [...capability.discrete].sort((left, right) => left - right);
  }
  const options: number[] = [];
  for (let seconds = capability.min; seconds <= capability.max; seconds += 1) {
    options.push(seconds);
  }
  return options.length > 0 ? options : [capability.min];
}

export function resolveVideoDurationCapability(
  model: VideoGenerationModelDescriptor | null | undefined,
): VideoDurationCapability {
  const descriptor = describeModel(model);
  if (!descriptor) {
    return DEFAULT_DURATION_CAPABILITY;
  }
  if (descriptor.has('openai')) {
    return { discrete: [4, 8, 12], min: 4, max: 12 };
  }
  if (descriptor.has('google') || descriptor.has('gemini') || descriptor.has('veo')) {
    if (descriptor.matches(/veo[-_ ]?3/)) {
      return { discrete: [4, 6, 8], min: 4, max: 8 };
    }
    return { discrete: [], min: 5, max: 8 };
  }
  if (descriptor.has('kuaishou') || descriptor.has('kling') || descriptor.has('kwai')) {
    return { discrete: [], min: 3, max: 15 };
  }
  if (descriptor.has('vidu')) {
    return { discrete: [], min: 1, max: 16 };
  }
  if (descriptor.has('bytedance') || descriptor.has('doubao') || descriptor.has('seedance')) {
    return { discrete: [], min: 2, max: 30 };
  }
  return DEFAULT_DURATION_CAPABILITY;
}

/** Nearest duration the model accepts; ties round down so a default stays short. */
export function snapVideoDuration(
  duration: number,
  capability: VideoDurationCapability,
): number {
  if (!Number.isFinite(duration)) {
    return capability.discrete[0] ?? capability.min;
  }
  const rounded = Math.round(duration);
  if (capability.discrete.length > 0) {
    return capability.discrete.reduce((best, option) => (
      Math.abs(option - rounded) < Math.abs(best - rounded) ? option : best
    ));
  }
  return Math.min(Math.max(rounded, capability.min), capability.max);
}

/** Aspect ratios the vendor documents for the model, in composer order. */
export function resolveVideoAspectRatioOptions(
  model: VideoGenerationModelDescriptor | null | undefined,
): readonly VideoGenerationAspectRatio[] {
  const descriptor = describeModel(model);
  if (!descriptor) {
    return ALL_ASPECT_RATIOS;
  }
  if (descriptor.has('openai')) {
    return LANDSCAPE_PORTRAIT_RATIOS;
  }
  if (descriptor.has('google') || descriptor.has('gemini') || descriptor.has('veo')) {
    return descriptor.matches(/veo[-_ ]?3/)
      ? LANDSCAPE_PORTRAIT_RATIOS
      : ALL_ASPECT_RATIOS;
  }
  return ALL_ASPECT_RATIOS;
}

/** Nearest supported aspect ratio for the model (portrait/wide are preserved). */
export function snapVideoAspectRatio(
  aspectRatio: VideoGenerationAspectRatio,
  options: readonly VideoGenerationAspectRatio[],
): VideoGenerationAspectRatio {
  if (options.includes(aspectRatio)) {
    return aspectRatio;
  }
  if (aspectRatio === '9:16' && options.includes('16:9')) {
    return '16:9';
  }
  return options[0] ?? '16:9';
}

interface ModelDescriptor {
  has: (needle: string) => boolean;
  matches: (pattern: RegExp) => boolean;
}

function describeModel(
  model: VideoGenerationModelDescriptor | null | undefined,
): ModelDescriptor | null {
  if (!model) {
    return null;
  }
  const haystack = [
    model.id,
    model.catalogKey,
    model.model,
    model.name,
    model.displayName,
    model.vendorCode,
    model.vendorName,
    model.apiFormat,
  ]
    .filter((value): value is string => typeof value === 'string')
    .join(' ')
    .toLowerCase();
  if (!haystack.trim()) {
    return null;
  }
  return {
    has: (needle) => haystack.includes(needle),
    matches: (pattern) => pattern.test(haystack),
  };
}
