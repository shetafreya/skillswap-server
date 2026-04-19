
mongoose.connect('mongodb://localhost:27017/crudApi')
.then(() => {
    console.log("connect successfull");
    
})
.catch((error) => {
    console.log("error");
    
})

module.exports = connectDB;