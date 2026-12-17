#* Welcome to the api
#*
#* Simple welcome message when arriving at the root path
#*
#* @get /
#* @serializer html
#*
function() {
  "<html><h1 style='color: green;'>Velkommen til Aleksanders kommunalvalg 2025 analyse API</h1></html>"
}

#* Run the pipeline
#*
#* This function updates the pipeline with the latest data.
#*
#* @get /pipeline/tar-make
#*
function() {
  targets::tar_make()
}

#* Get polls
#*
#* @get /polls
#*
function() {
  targets::tar_read(polls)
}
