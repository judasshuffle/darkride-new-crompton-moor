// BTTF sign client: create one private ride entity for this visitor.
(function () {
    var lastClick = 0;
    var rideURL = 'atp:/new-crompton-moor/bttf-boarding-20261204-v2/ride-entity.js';
    this.clickDownOnEntity = function (id, event) {
        if (event && event.isLeftButton === false) return;
        if (Date.now() - lastClick < 2000) return;
        lastClick = Date.now();
        var children = Entities.getChildrenIDs(MyAvatar.sessionUUID);
        if (children.some(function (child) {
            var p = Entities.getEntityProperties(child, ['name', 'script']);
            return p.name === 'NCM local BTTF ride session' && p.script === rideURL;
        })) return;
        var child = Entities.addEntity({
            type: 'Box', name: 'NCM local BTTF ride session',
            parentID: MyAvatar.sessionUUID, parentJointIndex: 65535,
            localPosition: {x: 0, y: 0, z: 0},
            dimensions: {x: 0.1, y: 0.1, z: 0.1},
            visible: false, collisionless: true, dynamic: false,
            script: rideURL
        }, 'local');
        print('NCM_BTTF_LOCAL_SESSION ' + child);
    };
});
