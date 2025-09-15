-- Initial DRISHTI Database Schema
-- This migration creates the core tables for the DRISHTI platform

-- Enable PostGIS extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create ENUM types
CREATE TYPE user_role AS ENUM ('citizen', 'officer', 'supervisor', 'admin');
CREATE TYPE report_status AS ENUM ('pending', 'in_progress', 'resolved', 'closed', 'rejected');
CREATE TYPE report_category AS ENUM ('infrastructure', 'safety', 'environment', 'traffic', 'public_services', 'other');
CREATE TYPE severity_level AS ENUM ('low', 'medium', 'high');
CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');

-- Users table (for both citizens and officers)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role user_role NOT NULL DEFAULT 'citizen',
    verification_status verification_status DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Citizens table (extends users)
CREATE TABLE citizens (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    date_of_birth DATE,
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'India',
    report_count INTEGER DEFAULT 0,
    reputation_score DECIMAL(3,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Officers table (extends users)
CREATE TABLE officers (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    badge_number VARCHAR(50) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    rank VARCHAR(50),
    current_location GEOMETRY(POINT, 4326),
    on_duty_status BOOLEAN DEFAULT false,
    shift_start TIME,
    shift_end TIME,
    mcp_channel_id VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Reports table
CREATE TABLE reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_id UUID NOT NULL REFERENCES citizens(id),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category report_category NOT NULL,
    location GEOMETRY(POINT, 4326) NOT NULL,
    address TEXT,
    landmark VARCHAR(255),
    status report_status DEFAULT 'pending',
    severity severity_level,
    priority_score INTEGER CHECK (priority_score >= 1 AND priority_score <= 10),
    assigned_officer_id UUID REFERENCES officers(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    
    -- Metadata
    device_info JSONB,
    app_version VARCHAR(50),
    
    -- AI Analysis will be stored in MongoDB, referenced by report_id
    ai_analysis_id VARCHAR(255)
);

-- Media files table
CREATE TABLE media_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_size BIGINT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    duration INTEGER, -- For audio/video files (in seconds)
    dimensions JSONB, -- For images/videos: {"width": 1920, "height": 1080}
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- S3 metadata
    s3_bucket VARCHAR(255),
    s3_key VARCHAR(500),
    s3_url VARCHAR(1000)
);

-- Report status history
CREATE TABLE report_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    old_status report_status,
    new_status report_status NOT NULL,
    changed_by UUID NOT NULL REFERENCES users(id),
    change_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Officer assignments
CREATE TABLE officer_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    officer_id UUID NOT NULL REFERENCES officers(id),
    assigned_by UUID NOT NULL REFERENCES users(id),
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    unassigned_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    notes TEXT
);

-- Area analysis cache (for City Intelligence Agent)
CREATE TABLE area_analysis_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bounds GEOMETRY(POLYGON, 4326) NOT NULL,
    analysis_data JSONB NOT NULL,
    mood_score DECIMAL(3,2),
    issue_count INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    
    -- Create spatial index
    CONSTRAINT valid_mood_score CHECK (mood_score >= -1.00 AND mood_score <= 1.00)
);

-- Predictive data cache
CREATE TABLE predictive_data_cache (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location GEOMETRY(POINT, 4326) NOT NULL,
    prediction_time TIMESTAMP NOT NULL,
    prediction_data JSONB NOT NULL,
    confidence_score DECIMAL(3,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL
);

-- MCP communication logs
CREATE TABLE mcp_communications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id VARCHAR(255) NOT NULL,
    report_id UUID REFERENCES reports(id),
    participants JSONB NOT NULL, -- Array of officer IDs
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    closed_at TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- System notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'report_update', 'assignment', 'alert', etc.
    data JSONB, -- Additional notification data
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    read_at TIMESTAMP
);

-- Create indexes for better performance

-- Users indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_active ON users(is_active);

-- Citizens indexes
CREATE INDEX idx_citizens_city ON citizens(city);
CREATE INDEX idx_citizens_reputation ON citizens(reputation_score);

-- Officers indexes
CREATE INDEX idx_officers_badge ON officers(badge_number);
CREATE INDEX idx_officers_department ON officers(department);
CREATE INDEX idx_officers_on_duty ON officers(on_duty_status);
CREATE INDEX idx_officers_location ON officers USING GIST(current_location);

-- Reports indexes
CREATE INDEX idx_reports_citizen ON reports(citizen_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_category ON reports(category);
CREATE INDEX idx_reports_severity ON reports(severity);
CREATE INDEX idx_reports_priority ON reports(priority_score);
CREATE INDEX idx_reports_assigned_officer ON reports(assigned_officer_id);
CREATE INDEX idx_reports_created_at ON reports(created_at);
CREATE INDEX idx_reports_location ON reports USING GIST(location);

-- Spatial indexes
CREATE INDEX idx_area_analysis_bounds ON area_analysis_cache USING GIST(bounds);
CREATE INDEX idx_predictive_location ON predictive_data_cache USING GIST(location);

-- Media files indexes
CREATE INDEX idx_media_report ON media_files(report_id);
CREATE INDEX idx_media_type ON media_files(file_type);

-- Notifications indexes
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_notifications_created ON notifications(created_at);

-- Create triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_citizens_updated_at BEFORE UPDATE ON citizens FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_officers_updated_at BEFORE UPDATE ON officers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_reports_updated_at BEFORE UPDATE ON reports FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create function to update citizen report count
CREATE OR REPLACE FUNCTION update_citizen_report_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE citizens SET report_count = report_count + 1 WHERE id = NEW.citizen_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE citizens SET report_count = report_count - 1 WHERE id = OLD.citizen_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_citizen_report_count_trigger
    AFTER INSERT OR DELETE ON reports
    FOR EACH ROW EXECUTE FUNCTION update_citizen_report_count();

-- Create views for common queries

-- Active reports view
CREATE VIEW active_reports AS
SELECT 
    r.*,
    c.first_name || ' ' || c.last_name as citizen_name,
    c.phone as citizen_phone,
    o.first_name || ' ' || o.last_name as officer_name,
    o.badge_number,
    ST_X(r.location) as longitude,
    ST_Y(r.location) as latitude
FROM reports r
JOIN citizens c ON r.citizen_id = c.id
LEFT JOIN officers o ON r.assigned_officer_id = o.id
WHERE r.status IN ('pending', 'in_progress');

-- Officer workload view
CREATE VIEW officer_workload AS
SELECT 
    o.id,
    o.badge_number,
    o.first_name || ' ' || o.last_name as officer_name,
    o.department,
    o.on_duty_status,
    COUNT(r.id) as active_cases,
    COUNT(CASE WHEN r.severity = 'high' THEN 1 END) as high_priority_cases
FROM officers o
LEFT JOIN reports r ON o.id = r.assigned_officer_id AND r.status IN ('pending', 'in_progress')
GROUP BY o.id, o.badge_number, o.first_name, o.last_name, o.department, o.on_duty_status;