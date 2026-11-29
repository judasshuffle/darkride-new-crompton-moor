// Click the platform sign to ride the locomotive. X returns to the platform.
(function () {
    var id, config;
    function leave(event) {
        if (!config || String(event.text || '').toLowerCase() !== 'x' || String(MyAvatar.parentID) !== config.driverID) return;
        var sign = Entities.getEntityProperties(id, ['position']);
        MyAvatar.parentID = Uuid.NULL;
        MyAvatar.position = Vec3.sum(sign.position, {x:0,y:1,z:2});
    }
    this.preload = function (entityID) {
        id = entityID;
        try { config = JSON.parse(Entities.getEntityProperties(id, ['userData']).userData).ncmBoarding; } catch (e) { return; }
        if (config) Controller.keyPressEvent.connect(leave);
    };
    this.clickDownOnEntity = function (entityID, event) {
        if (!config || event.isLeftButton === false) return;
        var train = Entities.getEntityProperties(config.driverID, ['type','position']);
        if (train.type !== 'Box') return;
        MyAvatar.parentID = config.driverID;
        MyAvatar.localPosition = {x:0,y:3.5,z:3};
        MyAvatar.localOrientation = Quat.IDENTITY;
        Camera.mode = 'third person';
    };
    this.unload = function () { if (config) Controller.keyPressEvent.disconnect(leave); };
});
