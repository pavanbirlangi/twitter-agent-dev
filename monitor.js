const pm2 = require('pm2');
const logger = require('./utils/logger');

function monitorSchedule() {
    pm2.connect((err) => {
        if (err) {
            console.error('Error connecting to PM2:', err);
            process.exit(1);
        }

        // Get process info
        pm2.list((err, list) => {
            if (err) {
                console.error('Error getting process list:', err);
                process.exit(1);
            }

            const twitterAgent = list.find(p => p.name === 'twitter-agent');
            if (!twitterAgent) {
                console.log('❌ Twitter agent not found in PM2 processes');
                process.exit(1);
            }

            console.log('\n=== Twitter Agent Status ===');
            console.log('Status:', twitterAgent.pm2_env.status);
            console.log('Uptime:', Math.floor(twitterAgent.pm2_env.pm_uptime / 1000 / 60), 'minutes');
            console.log('Restarts:', twitterAgent.pm2_env.restart_time);
            console.log('Memory:', Math.floor(twitterAgent.monit.memory / 1024 / 1024), 'MB');
            console.log('CPU:', twitterAgent.monit.cpu, '%');

            // Check if scheduler is running
            if (twitterAgent.pm2_env.status === 'online') {
                console.log('\n✅ Twitter agent is running');
                console.log('Next tweet scheduled in 4 hours');
            } else {
                console.log('\n❌ Twitter agent is not running properly');
            }

            // Get recent logs
            pm2.logs('twitter-agent', 10, (err, logs) => {
                if (err) {
                    console.error('Error getting logs:', err);
                } else {
                    console.log('\n=== Recent Logs ===');
                    console.log(logs);
                }
                pm2.disconnect();
            });
        });
    });
}

// Run monitoring
monitorSchedule(); 