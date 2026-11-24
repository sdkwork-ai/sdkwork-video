import { Check, Coins, RectangleHorizontal, RectangleVertical, Square } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import {
  DEFAULT_SDKWORK_GENERATION_VIDEO_MODE_CONFIG,
  type SdkworkGenerationVideoModeConfig,
} from '../generation-asset-config';
import {
  SdkworkGenerationModePopupBase as GenerationModePopupBase,
  type SdkworkGenerationModeSection as ConfigSection,
  formatGenerationCreditPoints,
} from '@sdkwork/generations-pc-studio/react';
import type {
  VideoDurationCapability,
  VideoGenerationAspectRatio,
} from '../video-generation-capability';
export type VideoGenerationConfig = SdkworkGenerationVideoModeConfig;

/** A section before its label is resolved by the translator. */
type SectionDefinition = Omit<ConfigSection<VideoGenerationConfig>, 'label'> & {
  labelKey: string;
};

const ASPECT_RATIO_ICONS = {
  '16:9': <RectangleHorizontal className="h-4 w-6" />,
  '1:1': <Square className="h-4 w-4" />,
  '9:16': <RectangleVertical className="h-6 w-4" />,
} satisfies Record<VideoGenerationAspectRatio, ReactElement>;

const RESOLUTION_SECTION: SectionDefinition = {
  id: 'resolution',
  labelKey: 'playground.videoSettings.resolution',
  type: 'select',
  valueKey: 'resolution',
  options: [
    { value: '720p', label: '720p' },
    { value: '1080p', label: '1080p', isVip: true },
    { value: '4k', label: '4K', isVip: true },
  ],
};

const COUNT_SECTION: SectionDefinition = {
  id: 'count',
  labelKey: 'playground.videoSettings.count',
  type: 'select',
  valueKey: 'count',
  options: [
    { value: 1, label: '1' },
    { value: 2, label: '2', isVip: true },
    { value: 3, label: '3', isVip: true },
    { value: 4, label: '4', isVip: true },
  ],
};

/**
 * The duration section follows the vendor rule: a discrete vendor gets a
 * fixed choice list, a range vendor keeps the slider with the vendor bounds.
 */
function createDurationSection(duration: VideoDurationCapability): SectionDefinition {
  if (duration.discrete.length > 0) {
    return {
      id: 'duration',
      labelKey: 'playground.videoSettings.duration',
      type: 'select',
      valueKey: 'duration',
      options: [...duration.discrete]
        .sort((left, right) => left - right)
        .map((value) => ({ value, label: `${value}s` })),
    };
  }
  return {
    id: 'duration',
    labelKey: 'playground.videoSettings.duration',
    type: 'slider',
    valueKey: 'duration',
    min: duration.min,
    max: duration.max,
    step: 1,
    unit: 's',
  };
}

function createAspectRatioSection(
  aspectRatios: readonly VideoGenerationAspectRatio[],
): SectionDefinition {
  return {
    id: 'aspectRatio',
    labelKey: 'playground.videoSettings.aspectRatio',
    type: 'select',
    valueKey: 'aspectRatio',
    options: aspectRatios.map((ratio) => ({
      value: ratio,
      label: ratio,
      icon: ASPECT_RATIO_ICONS[ratio],
    })),
  };
}

interface VideoGenerationModePopupProps {
  config: VideoGenerationConfig;
  onChangeConfig: (config: VideoGenerationConfig) => void;
  onGenerate: () => void;
  isGenerating?: boolean;
  canGenerate?: boolean;
  showCost?: number;
  /** Vendor duration rule of the selected model; defaults to a 3-15s slider. */
  duration?: VideoDurationCapability;
  /** Vendor aspect ratios of the selected model; defaults to every composer ratio. */
  aspectRatios?: readonly VideoGenerationAspectRatio[];
}

export function VideoGenerationModePopup({
  canGenerate = true,
  config,
  isGenerating = false,
  onChangeConfig,
  onGenerate,
  showCost,
  duration = { discrete: [], min: 3, max: 15 },
  aspectRatios = ['16:9', '1:1', '9:16'],
}: VideoGenerationModePopupProps) {
  const { i18n, t } = useTranslation();
  const sections: ConfigSection<VideoGenerationConfig>[] = [
    RESOLUTION_SECTION,
    createDurationSection(duration),
    createAspectRatioSection(aspectRatios),
    COUNT_SECTION,
  ].map((section) => ({
    ...section,
    label: t(section.labelKey),
  }));
  const getSummary = (current: VideoGenerationConfig) =>
    `${current.resolution} / ${current.duration}s / ${current.aspectRatio} / ${current.count}`;

  return (
    <GenerationModePopupBase
      canGenerate={canGenerate}
      config={config}
      generateLabel={t('playground.generate')}
      generatingLabel={t('playground.videoSettings.generating')}
      getSummary={getSummary}
      isGenerating={isGenerating}
      onChangeConfig={onChangeConfig}
      onGenerate={onGenerate}
      sections={sections}
      title={t('playground.videoSettings.title')}
      barClassName="sdkwork-studio-bottom-bar sdkwork-video-generation-bottom-bar"
      popupClassName="sdkwork-studio-settings-popup sdkwork-video-generation-settings-popup"
      renderExtraControls={() => (
        <>
          <button
            type="button"
            onClick={() => onChangeConfig({ ...config, syncAudioVideo: !config.syncAudioVideo })}
            data-active={config.syncAudioVideo ? 'true' : 'false'}
            className="sdkwork-studio-sync-chip"
          >
            <Check className={`h-3.5 w-3.5 transition-opacity ${config.syncAudioVideo ? 'opacity-100' : 'opacity-0'}`} />
            {t('playground.videoSettings.syncAudioVideo')}
          </button>
          {showCost !== undefined ? (
            <div className="sdkwork-studio-cost">
              <Coins className="h-3.5 w-3.5" />
              <span className="font-bold">{formatGenerationCreditPoints(showCost, i18n.language)}</span>
            </div>
          ) : null}
        </>
      )}
    />  );
}

export const DEFAULT_VIDEO_GENERATION_CONFIG: VideoGenerationConfig = {
  ...DEFAULT_SDKWORK_GENERATION_VIDEO_MODE_CONFIG,
};
