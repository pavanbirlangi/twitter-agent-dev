const mockTweets = [
  {
    id: '1234567890',
    text: 'Just launched my new Shopify store! Check it out at example.com #shopify #ecommerce',
    created_at: new Date().toISOString(),
    author_id: '987654321',
    public_metrics: {
      like_count: 25,
      reply_count: 5,
      retweet_count: 3,
      quote_count: 1
    }
  },
  {
    id: '2345678901',
    text: 'Looking for Shopify developers to join our team. DM if interested! #shopify #hiring',
    created_at: new Date().toISOString(),
    author_id: '876543210',
    public_metrics: {
      like_count: 15,
      reply_count: 8,
      retweet_count: 2,
      quote_count: 0
    }
  },
  {
    id: '3456789012',
    text: 'Shopify vs WooCommerce - which one do you prefer for your e-commerce store? #shopify #woocommerce',
    created_at: new Date().toISOString(),
    author_id: '765432109',
    public_metrics: {
      like_count: 30,
      reply_count: 12,
      retweet_count: 5,
      quote_count: 2
    }
  }
];

module.exports = mockTweets; 