-- Services reference table (seeded with service data)
CREATE TABLE services (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(30) NOT NULL CHECK (category IN ('video_generation', 'tts', 'image_generation', 'llm', 'tiktok_api')),
  daily_limit INTEGER,
  monthly_limit INTEGER,
  one_time_limit INTEGER,
  reset_period VARCHAR(20) CHECK (reset_period IN ('daily', 'monthly', 'one_time')),
  quality_score INTEGER NOT NULL DEFAULT 5 CHECK (quality_score BETWEEN 1 AND 10),
  supports_watermark_free BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Quota usage tracking (single-user, so unique on service_id)
CREATE TABLE quota_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id VARCHAR(50) NOT NULL REFERENCES services(id) ON DELETE CASCADE UNIQUE,
  daily_used INTEGER NOT NULL DEFAULT 0,
  monthly_used INTEGER NOT NULL DEFAULT 0,
  total_used INTEGER NOT NULL DEFAULT 0,
  daily_reset_at TIMESTAMPTZ NOT NULL DEFAULT (DATE_TRUNC('day', NOW()) + INTERVAL '1 day'),
  monthly_reset_at TIMESTAMPTZ NOT NULL DEFAULT (DATE_TRUNC('month', NOW()) + INTERVAL '1 month'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Quota usage audit log
CREATE TABLE quota_usage_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id VARCHAR(50) NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  job_id UUID REFERENCES jobs(id) ON DELETE SET NULL,
  units_consumed INTEGER NOT NULL DEFAULT 1,
  details JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_quota_usage_service ON quota_usage(service_id);
CREATE INDEX idx_quota_usage_log_service ON quota_usage_log(service_id);
CREATE INDEX idx_quota_usage_log_created ON quota_usage_log(created_at);

CREATE TRIGGER quota_usage_updated_at BEFORE UPDATE ON quota_usage FOR EACH ROW EXECUTE FUNCTION update_updated_at();
