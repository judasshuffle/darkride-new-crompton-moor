// Independent BTTF seat allocator hosted on the BTTF platform sign.
(function () {
    var root = '{f1b0bb56-fc6f-4d07-bf0f-9f98a5531472}';
    var channel = 'NCM-BTTF-SEATS-20261204';
    var leases = {}, timer;
    function caller() { return String(Script.remoteCallerID || ''); }
    function same(a,b) { return String(a || '').toLowerCase() === String(b || '').toLowerCase(); }
    function sweep() { var now = Date.now(); Object.keys(leases).forEach(function (id) { if (now - leases[id].beat > 14000 || !AvatarList.getAvatar(id)) delete leases[id]; }); }
    this.remotelyCallable = ['reserve','heartbeat','releaseSeat'];
    this.preload = function () { timer = Script.setInterval(sweep, 2000); print('NCM_BTTF_SEATS_READY'); };
    this.reserve = function (id, params) {
        var who = caller(), request = params && params[0], avatar = AvatarList.getAvatar(who);
        if (!avatar || !same(avatar.sessionUUID, who) || !request) return;
        sweep();
        var p = Entities.getEntityProperties(root, ['type','position']);
        if (!p.type || !p.position) { Messages.sendMessage(channel, JSON.stringify({recipient:who,request:request,error:'BTTF train position is unavailable.'})); return; }
        if (Object.keys(leases).some(function (k) { return k !== who; })) { Messages.sendMessage(channel, JSON.stringify({recipient:who,request:request,error:'The BTTF seat is occupied.'})); return; }
        leases[who] = {beat:Date.now()};
        Messages.sendMessage(channel, JSON.stringify({recipient:who,request:request,seat:{parent:root,position:{x:-0.62,y:0.2,z:4},worldPosition:p.position}}));
    };
    this.heartbeat = function () { var who = caller(); if (leases[who]) leases[who].beat = Date.now(); };
    this.releaseSeat = function () { delete leases[caller()]; };
    this.unload = function () { if (timer) Script.clearInterval(timer); };
});
