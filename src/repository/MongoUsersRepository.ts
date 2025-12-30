import bcrypt from 'bcryptjs';
import { User as UserModel } from '../models/User';

function toUser(u: any) {
  if (!u) return null;
  const obj = u.toObject ? u.toObject() : u;
  return { id: obj._id.toString(), username: obj.username, password: obj.password, name: obj.name, tags: obj.tags };
}

export class MongoUsersRepository {
  async findByUsername(username: string) {
    const u = await UserModel.findOne({ username }).exec();
    return toUser(u);
  }

  async findById(id: string) {
    const u = await UserModel.findById(id).exec();
    return toUser(u);
  }

  async create({ username, password, name, tags = [] }: any) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);
    const u = new UserModel({ username, password: hash, name, tags });
    await u.save();
    return toUser(u);
  }

  async updatePassword(userId: string, newHashOrPlain: string) {
    // assume caller gives hashed password; if plain, hash it
    let hash = newHashOrPlain;
    if (!hash.startsWith('$2')) {
      const salt = bcrypt.genSaltSync(10);
      hash = bcrypt.hashSync(newHashOrPlain, salt);
    }
    const r = await UserModel.updateOne({ _id: userId }, { $set: { password: hash } }).exec();
    return r.modifiedCount > 0 || r.matchedCount > 0;
  }
}
