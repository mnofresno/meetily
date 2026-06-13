'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useTranscripts } from '@/contexts/TranscriptContext';
import { 
  AlertCircle, 
  TrendingUp, 
  Activity,
  Mic,
  Smile,
  Frown,
  Meh,
  ShieldAlert,
  Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Transcript } from '@/types';

export function InterviewGuard() {
  const { transcripts } = useTranscripts();

  // Aggregate insights from all final transcripts
  const insights = useMemo(() => {
    return transcripts
      .filter(t => !t.is_partial && t.insights)
      .map(t => ({
        ...t.insights!,
        timestamp: t.audio_start_time || 0,
        text: t.text
      }));
  }, [transcripts]);

  // Calculate cumulative stats
  const stats = useMemo(() => {
    if (insights.length === 0) return null;

    const totalInsights = insights.length;
    const avgScore = insights.reduce((acc, curr) => acc + curr.overall_score, 0) / totalInsights;
    
    // Count red flags (similarity penalty > 0)
    const redFlags = insights.filter(i => i.similarity.penalty > 0);
    
    // Average sentiment
    const avgSentiment = insights.reduce((acc, curr) => acc + curr.sentiment.score, 0) / totalInsights;
    
    // Talk time balance (heuristic score is based on duration and filler words)
    const avgHeuristic = insights.reduce((acc, curr) => acc + curr.heuristic.score, 0) / totalInsights;

    return {
      avgScore,
      redFlagsCount: redFlags.length,
      avgSentiment,
      avgHeuristic,
      totalSegments: totalInsights
    };
  }, [insights]);

  if (insights.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
        <Activity className="w-16 h-16 text-gray-300 animate-pulse" />
        <h3 className="text-xl font-semibold text-gray-600">Waiting for insights...</h3>
        <p className="text-gray-400 max-w-md">
          Start recording to see real-time feedback on your interview performance, 
          sentiment analysis, and talk-time balance.
        </p>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getSentimentIcon = (score: number) => {
    if (score > 0.05) return <Smile className="w-5 h-5 text-green-500" />;
    if (score < -0.05) return <Frown className="w-5 h-5 text-red-500" />;
    return <Meh className="w-5 h-5 text-gray-500" />;
  };

  return (
    <div className="flex flex-col h-full bg-gray-50/50 p-6 space-y-6 overflow-y-auto custom-scrollbar">
      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="shadow-sm border-0 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <TrendingUp className="w-4 h-4 mr-2" />
              Overall Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${stats?.avgScore && stats.avgScore >= 70 ? 'text-green-600' : 'text-yellow-600'}`}>
              {stats?.avgScore.toFixed(0)}/100
            </div>
            <Progress value={stats?.avgScore} className="h-1.5 mt-2" />
          </CardContent>
        </Card>

        <Card className="shadow-sm border-0 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <ShieldAlert className="w-4 h-4 mr-2 text-red-500" />
              Red Flags
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {stats?.redFlagsCount}
            </div>
            <p className="text-xs text-gray-400 mt-1">Potentially negative patterns</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-0 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <Smile className="w-4 h-4 mr-2 text-blue-500" />
              Sentiment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {stats?.avgSentiment.toFixed(2)}
            </div>
            <p className="text-xs text-gray-400 mt-1">Average positivity/negativity</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-0 bg-white">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <Mic className="w-4 h-4 mr-2 text-purple-500" />
              Engagement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {stats?.avgHeuristic.toFixed(0)}%
            </div>
            <p className="text-xs text-gray-400 mt-1">Talk-time & clarity score</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-time Insight Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-semibold text-gray-700 flex items-center">
              <Activity className="w-5 h-5 mr-2 text-blue-500" />
              Live Insights
            </h4>
            <Badge variant="outline" className="text-gray-500">
              {stats?.totalSegments} segments analyzed
            </Badge>
          </div>
          
          <div className="space-y-3 pb-8">
            {insights.slice().reverse().map((insight, idx) => (
              <motion.div
                key={`${insight.timestamp}-${idx}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-mono text-gray-400">
                      [{new Date(insight.timestamp * 1000).toISOString().substr(14, 5)}]
                    </span>
                    {getSentimentIcon(insight.sentiment.score)}
                    <Badge variant="secondary" className={getScoreColor(insight.overall_score)}>
                      Score: {insight.overall_score}
                    </Badge>
                  </div>
                  {insight.similarity.penalty > 0 && (
                    <Badge variant="destructive" className="animate-pulse">
                      Red Flag
                    </Badge>
                  )}
                </div>
                
                <p className="text-sm text-gray-800 leading-relaxed italic border-l-2 border-blue-100 pl-3 mb-3">
                  "{insight.text}"
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="text-[11px] bg-gray-50 p-2 rounded-lg">
                    <div className="font-bold text-gray-500 uppercase flex items-center mb-1">
                      <Mic className="w-3 h-3 mr-1" /> Dynamics
                    </div>
                    <p className="text-gray-600 line-clamp-2">{insight.heuristic.details}</p>
                  </div>
                  <div className="text-[11px] bg-gray-50 p-2 rounded-lg">
                    <div className="font-bold text-gray-500 uppercase flex items-center mb-1">
                      <Smile className="w-3 h-3 mr-1" /> Sentiment
                    </div>
                    <p className="text-gray-600 line-clamp-2">{insight.sentiment.details}</p>
                  </div>
                  <div className="text-[11px] bg-gray-50 p-2 rounded-lg">
                    <div className="font-bold text-gray-500 uppercase flex items-center mb-1">
                      <ShieldAlert className="w-3 h-3 mr-1" /> Concerns
                    </div>
                    <p className="text-gray-600 line-clamp-2">{insight.similarity.details || "None detected"}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Actionable Feedback */}
        <div className="space-y-4">
          <h4 className="text-lg font-semibold text-gray-700 flex items-center">
            <Info className="w-5 h-5 mr-2 text-purple-500" />
            Suggestions
          </h4>
          
          <div className="space-y-3">
            {stats && stats.avgScore < 75 && (
              <Card className="border-l-4 border-l-yellow-400 shadow-sm bg-white">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Communication Clarity</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Try to reduce filler words and use descriptive connectors to link your ideas more effectively.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
            
            {stats && stats.redFlagsCount > 0 && (
              <Card className="border-l-4 border-l-red-500 shadow-sm bg-white">
                <CardContent className="p-4">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Interview Warnings</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Some patterns matching negative interview behaviors were detected. Review your last few responses.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-l-4 border-l-green-500 shadow-sm bg-white">
              <CardContent className="p-4">
                <div className="flex items-start space-x-3">
                  <TrendingUp className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-gray-800">Show Growth Mindset</p>
                    <p className="text-xs text-gray-600 mt-1">
                      Emphasize what you learned from past challenges. This usually boosts similarity scores with top candidates.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
