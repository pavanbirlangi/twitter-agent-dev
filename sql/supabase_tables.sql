-- Create tweet_cycles table
CREATE TABLE tweet_cycles (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    cycle_start TIMESTAMP WITH TIME ZONE NOT NULL,
    stored_tweets JSONB NOT NULL,
    replies_sent INTEGER DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('active', 'completed', 'paused')),
    next_search_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create refined_tweets table
CREATE TABLE refined_tweets (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    original_tweet_id TEXT NOT NULL,
    original_content TEXT NOT NULL,
    refined_content TEXT NOT NULL,
    cycle_id UUID REFERENCES tweet_cycles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create RLS (Row Level Security) policies
ALTER TABLE tweet_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE refined_tweets ENABLE ROW LEVEL SECURITY;

-- Create policies for tweet_cycles
CREATE POLICY "Enable read access for authenticated users" ON tweet_cycles
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert for authenticated users" ON tweet_cycles
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users" ON tweet_cycles
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Create policies for refined_tweets
CREATE POLICY "Enable read access for authenticated users" ON refined_tweets
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert for authenticated users" ON refined_tweets
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users" ON refined_tweets
    FOR UPDATE USING (auth.role() = 'authenticated');

-- Create indexes for better performance
CREATE INDEX idx_tweet_cycles_status ON tweet_cycles(status);
CREATE INDEX idx_tweet_cycles_next_search_date ON tweet_cycles(next_search_date);
CREATE INDEX idx_refined_tweets_cycle_id ON refined_tweets(cycle_id);
CREATE INDEX idx_refined_tweets_original_tweet_id ON refined_tweets(original_tweet_id); 