-- Create api_costs table for monitoring API usage and costs
CREATE TABLE IF NOT EXISTS api_costs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  operation VARCHAR(50) NOT NULL, -- 'image_generate', 'image_edit', etc.
  model VARCHAR(100) NOT NULL, -- 'gemini-2.5-flash-image-preview'
  cost_estimate DECIMAL(10, 4) NOT NULL DEFAULT 0.01, -- Estimated cost in EUR
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  metadata JSONB, -- Additional metadata like prompt_length, image_size, etc.
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for efficient querying
CREATE INDEX IF NOT EXISTS idx_api_costs_user_id ON api_costs(user_id);
CREATE INDEX IF NOT EXISTS idx_api_costs_operation ON api_costs(operation);
CREATE INDEX IF NOT EXISTS idx_api_costs_created_at ON api_costs(created_at);

-- Create index for cost analysis queries
CREATE INDEX IF NOT EXISTS idx_api_costs_user_operation ON api_costs(user_id, operation, created_at);
