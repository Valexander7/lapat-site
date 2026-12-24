export default {testDir:'tests',fullyParallel:true,workers:4,use:{baseURL:'http://127.0.0.1:4188/',permissions:['clipboard-read','clipboard-write']},
 webServer:{command:'python3 -m http.server 4188 -b 127.0.0.1 -d dist',url:'http://127.0.0.1:4188/',reuseExistingServer:false}};
