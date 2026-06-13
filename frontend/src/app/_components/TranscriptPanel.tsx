import { VirtualizedTranscriptView } from '@/components/VirtualizedTranscriptView';
import { PermissionWarning } from '@/components/PermissionWarning';
import { Button } from '@/components/ui/button';
import { ButtonGroup } from '@/components/ui/button-group';
import { Copy, GlobeIcon, Mic, ShieldAlert, ListMusic } from 'lucide-react';
import { useTranscripts } from '@/contexts/TranscriptContext';
import { useConfig } from '@/contexts/ConfigContext';
import { useRecordingState } from '@/contexts/RecordingStateContext';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';
import { ModalType } from '@/hooks/useModalState';
import { useIsLinux } from '@/hooks/usePlatform';
import { useMemo, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InterviewGuard } from '@/components/InterviewGuard/InterviewGuard';

/**
 * TranscriptPanel Component
 *
 * Displays transcript content with controls for copying and language settings.
 * Uses TranscriptContext, ConfigContext, and RecordingStateContext internally.
 */

interface TranscriptPanelProps {
  // indicates stop-processing state for transcripts; derived from backend statuses.
  isProcessingStop: boolean;
  isStopping: boolean;
  showModal: (name: ModalType, message?: string) => void;
}

export function TranscriptPanel({
  isProcessingStop,
  isStopping,
  showModal
}: TranscriptPanelProps) {
  const [activeTab, setActiveTab] = useState('transcript');
  // Contexts
  const { transcripts, transcriptContainerRef, copyTranscript } = useTranscripts();
  const { transcriptModelConfig } = useConfig();
  const { isRecording, isPaused } = useRecordingState();
  const { checkPermissions, isChecking, hasSystemAudio, hasMicrophone } = usePermissionCheck();
  const isLinux = useIsLinux();

  // Convert transcripts to segments for virtualized view
  const segments = useMemo(() =>
    transcripts.map(t => ({
      id: t.id,
      timestamp: t.audio_start_time ?? 0,
      endTime: t.audio_end_time,
      text: t.text,
      confidence: t.confidence,
    })),
    [transcripts]
  );

  return (
    <div ref={transcriptContainerRef} className="w-full border-r border-gray-200 bg-white flex flex-col overflow-hidden">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
        {/* Title area - Sticky header with Tabs */}
        <div className="sticky top-0 z-10 bg-white p-4 border-b border-gray-100 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-800 flex items-center">
              <Mic className="w-5 h-5 mr-2 text-blue-500" />
              Live Session
            </h2>
            
            <div className="flex items-center space-x-4">
              <TabsList className="bg-gray-100/80">
                <TabsTrigger value="transcript" className="flex items-center">
                  <ListMusic className="w-4 h-4 mr-2" />
                  Transcript
                </TabsTrigger>
                <TabsTrigger value="interview-guard" className="flex items-center">
                  <ShieldAlert className="w-4 h-4 mr-2" />
                  Interview Guard
                </TabsTrigger>
              </TabsList>

              <ButtonGroup>
                {transcripts?.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyTranscript}
                    title="Copy Transcript"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    <span className='hidden md:inline'>Copy</span>
                  </Button>
                )}
                {transcriptModelConfig.provider === "localWhisper" &&
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => showModal('languageSettings')}
                    title="Language"
                  >
                    <GlobeIcon className="w-4 h-4 mr-2" />
                    <span className='hidden md:inline'>Language</span>
                  </Button>
                }
              </ButtonGroup>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <TabsContent value="transcript" className="m-0 h-full">
            {/* Permission Warning - Not needed on Linux */}
            {!isRecording && !isChecking && !isLinux && (
              <div className="flex justify-center px-4 pt-4">
                <PermissionWarning
                  hasMicrophone={hasMicrophone}
                  hasSystemAudio={hasSystemAudio}
                  onRecheck={checkPermissions}
                  isRechecking={isChecking}
                />
              </div>
            )}

            {/* Transcript content */}
            <div className="pb-24 pt-4">
              <div className="flex justify-center">
                <div className="w-2/3 max-w-[750px]">
                  <VirtualizedTranscriptView
                    segments={segments}
                    isRecording={isRecording}
                    isPaused={isPaused}
                    isProcessing={isProcessingStop}
                    isStopping={isStopping}
                    enableStreaming={isRecording}
                    showConfidence={true}
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="interview-guard" className="m-0 h-full">
            <InterviewGuard />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
