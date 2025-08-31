const Group = require('../models/Group');
const User = require('../models/User');

// ------------------- CREATE GROUP -------------------
exports.createGroup = async (req, res) => {
  try {
    const { name, description } = req.body;

    const existing = await Group.findOne({ name });
    if (existing) {
      return res.status(400).json({ message: 'Group already exists ❌' });
    }

    const group = new Group({ name, description });
    await group.save();

    res.json({ message: 'Group created ✅', group });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error creating group ❌' });
  }
};

// ------------------- GET ALL GROUPS -------------------
exports.getGroups = async (req, res) => {
  try {
    const groups = await Group.find();
    res.json(groups);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching groups ❌' });
  }
};

// ------------------- JOIN GROUP -------------------
exports.joinGroup = async (req, res) => {
  try {
    const { groupId } = req.body;
    const userId = req.user.id; // from JWT middleware

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ message: 'Group not found ❌' });

    if (group.members.includes(userId)) {
      return res.status(400).json({ message: 'Already a member ❌' });
    }

    group.members.push(userId);
    await group.save();

    res.json({ message: 'Joined group ✅', group });
  } catch (err) {
    res.status(500).json({ message: 'Error joining group ❌' });
  }
};
