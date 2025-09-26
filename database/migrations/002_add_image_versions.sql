-- Add image_versions table for storing different versions of images in image-edit threads
CREATE TABLE image_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID REFERENCES threads(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  prompt TEXT NOT NULL,
  is_original BOOLEAN DEFAULT FALSE NOT NULL,
  version_number INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes for image_versions
CREATE INDEX idx_image_versions_thread_id ON image_versions(thread_id);
CREATE INDEX idx_image_versions_user_id ON image_versions(user_id);
CREATE INDEX idx_image_versions_created_at ON image_versions(created_at DESC);

-- Enable RLS for image_versions
ALTER TABLE image_versions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for image_versions
CREATE POLICY "Users can view image versions from own threads" ON image_versions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM threads 
    WHERE threads.id = image_versions.thread_id 
    AND threads.user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert image versions to own threads" ON image_versions FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM threads 
    WHERE threads.id = image_versions.thread_id 
    AND threads.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update image versions in own threads" ON image_versions FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM threads 
    WHERE threads.id = image_versions.thread_id 
    AND threads.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete image versions from own threads" ON image_versions FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM threads 
    WHERE threads.id = image_versions.thread_id 
    AND threads.user_id = auth.uid()
  )
);

-- Add trigger for image_versions updated_at
CREATE TRIGGER update_image_versions_updated_at BEFORE UPDATE ON image_versions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
