pub mod heuristics;
pub mod sentiment;
pub mod similarity;

pub use heuristics::HeuristicScorer;
pub use sentiment::SentimentScorer;
pub use similarity::SimilarityScorer;

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScoringResult {
    pub score: f32,
    pub penalty: f32,
    pub label: String,
    pub reasons: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InsightUpdate {
    pub overall_score: i32,
    pub sentiment: ScoringResult,
    pub similarity: f32,
    pub heuristics: ScoringResult,
}

pub struct ScoringManager<'a> {
    pub heuristics: HeuristicScorer,
    pub sentiment: SentimentScorer<'a>,
    pub similarity: Option<SimilarityScorer>,
    pub current_overshare_score: i32,
}

impl<'a> ScoringManager<'a> {
    pub fn new() -> Self {
        Self {
            heuristics: HeuristicScorer::new(),
            sentiment: SentimentScorer::new(),
            similarity: None,
            current_overshare_score: 0,
        }
    }

    pub fn set_similarity(&mut self, scorer: SimilarityScorer) {
        self.similarity = Some(scorer);
    }

    pub fn process_text(&mut self, text: &str, duration_secs: f32) -> InsightUpdate {
        let (heur_p, heur_reasons) = self.heuristics.score(text, duration_secs);
        let (sent_p, sent_label) = self.sentiment.score(text);
        
        let mut sim_score = 0.0;
        let mut sim_penalty = 0.0;
        if let Some(ref mut sim) = self.similarity {
            if let Ok((p, s)) = sim.score(text) {
                sim_penalty = p;
                sim_score = s;
            }
        }

        let total_penalty = (heur_p + sent_p + sim_penalty) as i32;
        self.current_overshare_score = (self.current_overshare_score + total_penalty).max(0).min(100);

        InsightUpdate {
            overall_score: self.current_overshare_score,
            sentiment: ScoringResult {
                score: 0.0,
                penalty: sent_p,
                label: sent_label,
                reasons: Vec::new(),
            },
            similarity: sim_score,
            heuristics: ScoringResult {
                score: 0.0,
                penalty: heur_p,
                label: String::new(),
                reasons: heur_reasons,
            },
        }
    }
}
