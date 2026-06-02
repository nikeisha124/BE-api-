
const response = (status, message, data = null) => {
  if (data) {
    
    return {
      status: status,
      message: message,
      data: data
    };
  } else {
    
    return {
      status: status,
      message: message
    };
  }
};

module.exports = {
  response
};