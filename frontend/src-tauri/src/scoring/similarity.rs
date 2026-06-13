use anyhow::{Result, anyhow};
use ndarray::{Array2, ArrayView, Axis};
use ort::session::Session;
use ort::value::TensorRef;
use tokenizers::Tokenizer;

pub struct SimilarityScorer {
    session: Session,
    tokenizer: Tokenizer,
    red_flag_embeddings: Vec<Vec<f32>>,
}

impl SimilarityScorer {
    pub fn new(model_path: &str, tokenizer_path: &str) -> Result<Self> {
        let session = Session::builder()?
            .commit_from_file(model_path)?;
        
        let tokenizer = Tokenizer::from_file(tokenizer_path)
            .map_err(|e| anyhow!("Failed to load tokenizer: {}", e))?;

        let mut scorer = Self {
            session,
            tokenizer,
            red_flag_embeddings: Vec::new(),
        };

        // Predetermined red flags (same as interview_guard + English)
        let red_flags = vec![
            "Odio mi empresa anterior y a mi jefe",
            "El mercado laboral es una basura total",
            "Estoy desesperado por conseguir cualquier trabajo",
            "Me rechazaron de todos lados por mi culpa",
            "No soporto a mis compañeros actuales",
            "Solo me importa el salario y nada más",
            "I hate my previous company and my boss",
            "The job market is total garbage",
            "I'm desperate to get any job",
            "I was rejected everywhere because of me",
            "I can't stand my current colleagues",
            "I only care about the salary and nothing else",
            "My previous manager was incompetent",
            "I don't have a growth mindset",
        ];

        for flag in red_flags {
            let emb = scorer.encode(flag)?;
            scorer.red_flag_embeddings.push(emb);
        }

        Ok(scorer)
    }

    pub fn encode(&mut self, text: &str) -> Result<Vec<f32>> {
        let encoding = self
            .tokenizer
            .encode(text, true)
            .map_err(|e| anyhow!("Tokenization failed: {}", e))?;

        let input_ids = encoding
            .get_ids()
            .iter()
            .map(|&x| x as i64)
            .collect::<Vec<_>>();
        let attention_mask = encoding
            .get_attention_mask()
            .iter()
            .map(|&x| x as i64)
            .collect::<Vec<_>>();
        
        // Some models don't need token_type_ids, but all-MiniLM does.
        let token_type_ids = encoding
            .get_type_ids()
            .iter()
            .map(|&x| x as i64)
            .collect::<Vec<_>>();

        let batch_size = 1;
        let seq_len = input_ids.len();

        let input_ids_array = Array2::from_shape_vec((batch_size, seq_len), input_ids)?;
        let attention_mask_array = Array2::from_shape_vec((batch_size, seq_len), attention_mask)?;
        let token_type_ids_array = Array2::from_shape_vec((batch_size, seq_len), token_type_ids)?;

        let inputs = ort::inputs![
            "input_ids" => TensorRef::from_array_view(input_ids_array.view())?,
            "attention_mask" => TensorRef::from_array_view(attention_mask_array.view())?,
            "token_type_ids" => TensorRef::from_array_view(token_type_ids_array.view())?,
        ];

        let outputs = self.session.run(inputs)?;

        // Mean pooling: for simplified sentence embedding
        let output_value = outputs.get("last_hidden_state")
            .ok_or_else(|| anyhow!("Output 'last_hidden_state' not found"))?;
        
        let (shape, data) = output_value.try_extract_tensor::<f32>()?;
        let dims: Vec<usize> = shape.iter().map(|&d| d as usize).collect();
        let last_hidden_state = ArrayView::from_shape(ndarray::IxDyn(&dims), data)?;

        // Calculate mean across the sequence dimension (Axis 1)
        let mean_embedding = last_hidden_state
            .mean_axis(Axis(1))
            .ok_or_else(|| anyhow!("Failed to calculating mean embedding"))?;
        let mut vec = mean_embedding.to_owned().into_raw_vec_and_offset().0;

        // L2 normalization for cosine similarity
        let norm = vec.iter().map(|x| x * x).sum::<f32>().sqrt();
        if norm > 0.0 {
            for x in vec.iter_mut() {
                *x /= norm;
            }
        }

        Ok(vec)
    }

    pub fn score(&mut self, text: &str) -> Result<(f32, f32)> {
        if text.trim().is_empty() {
            return Ok((0.0, 0.0));
        }

        let query_emb = self.encode(text)?;
        let mut max_sim = 0.0f32;

        for flag_emb in &self.red_flag_embeddings {
            let sim: f32 = query_emb
                .iter()
                .zip(flag_emb.iter())
                .map(|(a, b)| a * b)
                .sum();
            if sim > max_sim {
                max_sim = sim;
            }
        }

        // Threshold: same as interview_guard (0.45)
        if max_sim > 0.45 {
            Ok((20.0, max_sim))
        } else {
            Ok((0.0, max_sim))
        }
    }
}
