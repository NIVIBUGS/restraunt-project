import Menu from '../models/Menu.js';

export const getMenus = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100;
    const skip = (page - 1) * limit;

    let filter = {};
    if (req.query.restaurantId) {
      filter.restaurantId = req.query.restaurantId;
    } else if (req.restaurantFilter) {
      filter = req.restaurantFilter;
    } else {
      return res.status(400).json({ message: 'Restaurant ID is required' });
    }

    const menus = await Menu.find(filter).skip(skip).limit(limit);
    const total = await Menu.countDocuments(filter);

    res.json({
      menus,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const createMenu = async (req, res) => {
  try {
    const menu = new Menu({ 
      ...req.body, 
      restaurantId: req.user.restaurantId 
    });
    await menu.save();
    res.status(201).json(menu);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const updateMenu = async (req, res) => {
  try {
    const menu = await Menu.findOneAndUpdate(
      { _id: req.params.id, ...req.restaurantFilter }, 
      req.body, 
      { new: true }
    );
    if (!menu) return res.status(404).json({ message: 'Menu item not found or unauthorized' });
    res.json(menu);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const deleteMenu = async (req, res) => {
  try {
    const menu = await Menu.findOneAndDelete({ _id: req.params.id, ...req.restaurantFilter });
    if (!menu) return res.status(404).json({ message: 'Menu item not found or unauthorized' });
    res.json({ message: 'Menu item deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
