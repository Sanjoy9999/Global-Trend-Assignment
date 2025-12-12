import mongoose from 'mongoose';

const dataSchema = new mongoose.Schema({
    rawData:{
        type: mongoose.Schema.Types.Mixed,
        required: true,
    }
},{
    timestamps: true,
});

const Data = mongoose.model('Data', dataSchema);
export default Data;