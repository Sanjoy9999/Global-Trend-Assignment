import { Schema, model } from "mongoose";

const cacheSchema = new Schema(
  {
    data: {
      type: Schema.Types.ObjectId,
      ref: "Data",
      required: true,
      unique: true,
    },
    parameters:{
        type:String,
    },
    requestUrl:{
        type:String,
        required:true,
        index:true,
    }
  },
  {
    timestamps: true,
  }
);

const Cache = model("Cache", cacheSchema);

export default Cache;
