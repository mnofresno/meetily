pub struct HeuristicScorer {
    connectors: Vec<String>,
}

impl HeuristicScorer {
    pub fn new() -> Self {
        let connectors = vec![
            "entonces",
            "luego",
            "además",
            "también",
            "porque",
            "pero",
            "aunque",
            "sin embargo",
            "así que",
            // English connectors as well for broader support
            "and",
            "so",
            "but",
            "because",
            "actually",
            "basically",
            "literally",
        ]
        .into_iter()
        .map(String::from)
        .collect();

        Self { connectors }
    }

    pub fn score(&self, text: &str, talk_time: f32) -> (f32, Vec<String>) {
        let mut score = 0.0;
        let mut reasons = Vec::new();

        let words: Vec<&str> = text.split_whitespace().collect();
        
        // 1. Talk Time (Scaled to 60s)
        if talk_time > 45.0 {
            score += 40.0;
            reasons.push("🚨 Talk time too high! You've been speaking for over 45s.".to_string());
        } else if talk_time > 30.0 {
            score += 20.0;
            reasons.push("⚠️ Be careful with the duration. You're approaching 30s.".to_string());
        }

        // 2. Connector count (Fillers)
        let mut conn_count = 0;
        for word in &words {
            if self.connectors.contains(&word.to_lowercase()) {
                conn_count += 1;
            }
        }

        if conn_count > 8 {
            score += 15.0;
            reasons.push("🔄 High connector usage. Try to be more direct.".to_string());
        }

        (score, reasons)
    }
}
