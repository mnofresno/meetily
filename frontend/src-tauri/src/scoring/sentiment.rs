use vader_sentiment::SentimentIntensityAnalyzer;

pub struct SentimentScorer<'a> {
    analyzer: SentimentIntensityAnalyzer<'a>,
}

impl<'a> SentimentScorer<'a> {
    pub fn new() -> Self {
        Self {
            analyzer: SentimentIntensityAnalyzer::new(),
        }
    }

    pub fn score(&self, text: &str) -> (f32, String) {
        if text.trim().is_empty() {
            return (0.0, "Neutral".to_string());
        }

        let scores = self.analyzer.polarity_scores(text);
        let compound = scores.get("compound").copied().unwrap_or(0.0) as f32;
        let neg = scores.get("neg").copied().unwrap_or(0.0) as f32;

        let mut penalty = 0.0;
        let sentiment = if compound >= 0.05 {
            "Positive"
        } else if compound <= -0.05 {
            if neg > 0.3 {
                penalty = 25.0;
            } else {
                penalty = 10.0;
            }
            "Negative"
        } else {
            "Neutral"
        };

        (penalty, sentiment.to_string())
    }
}
